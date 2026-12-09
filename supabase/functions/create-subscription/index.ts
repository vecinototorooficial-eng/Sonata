import Stripe from 'https://esm.sh/stripe@17.7.0?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

const OPEN = new Set(['trialing', 'active', 'past_due', 'incomplete', 'paused']);

function intentFrom(subscription: Stripe.Subscription) {
  const setup = subscription.pending_setup_intent;
  const invoice = subscription.latest_invoice;
  const payment = invoice && typeof invoice !== 'string' ? invoice.payment_intent : null;
  const setupSecret = setup && typeof setup !== 'string' ? setup.client_secret : '';
  const paymentSecret = payment && typeof payment !== 'string' ? payment.client_secret : '';
  const clientSecret = setupSecret || paymentSecret;
  if (!clientSecret) return null;
  return { type: setupSecret ? 'setup' : 'payment', clientSecret };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const auth = req.headers.get('Authorization') || '';
  const supabase = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_ANON_KEY') || '', {
    global: { headers: { Authorization: auth } }
  });
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;
  if (!user?.email) return json({ error: 'auth' }, 401);
  const payload = await req.json().catch(() => ({}));
  const planRequested = payload.plan === 'month' ? 'month' : 'year';
  const priceId = String(payload.priceId || '');
  if (!priceId.startsWith('price_')) return json({ error: 'price' }, 400);
  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', { apiVersion: '2024-11-20.acacia' });

  const stripePrice = await stripe.prices.retrieve(priceId);
  const interval = stripePrice.recurring?.interval;
  const planFromPrice = interval === 'month' ? 'month' : interval === 'year' ? 'year' : null;
  if (!planFromPrice) return json({ error: 'price-plan' }, 400);
  if (planRequested !== planFromPrice) return json({ error: 'plan' }, 400);

  const { data: currentEntitlement } = await supabase
    .from('entitlements')
    .select('status,trial_end,current_period_end')
    .eq('user_id', user.id)
    .maybeSingle();

  const currentEnd = currentEntitlement?.current_period_end
    ? Date.parse(currentEntitlement.current_period_end)
    : 0;
  const hasActiveSubscription =
    !!currentEntitlement &&
    (currentEntitlement.status === 'active' || currentEntitlement.status === 'trialing') &&
    (currentEnd ? currentEnd > Date.now() : true);
  if (hasActiveSubscription) return json({ error: 'active' }, 409);

  const trialAlreadyUsed = !!currentEntitlement?.trial_end;
  // Trial is server-defined and only allowed once per user.
  const trial = planFromPrice === 'year' && !trialAlreadyUsed;

  const idempotencyKey = `sonata-sub:${user.id}:${planFromPrice}:${priceId}:${trial ? 'trial' : 'no-trial'}`;

  const existing = await stripe.customers.list({ email: user.email, limit: 1 });
  const customer = existing.data[0] || await stripe.customers.create({
    email: user.email,
    metadata: { user_id: user.id }
  });
  const listed = await stripe.subscriptions.list({ customer: customer.id, status: 'all', limit: 20 });
  const open = listed.data.find((item) => OPEN.has(item.status));
  if (open) {
    if (open.status !== 'incomplete') return json({ error: 'subscribed' }, 409);
    const current = await stripe.subscriptions.retrieve(open.id, {
      expand: ['latest_invoice.payment_intent', 'pending_setup_intent']
    });
    const reused = intentFrom(current);
    if (!reused) return json({ error: 'intent' }, 502);
    return json(reused);
  }
  const admin = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
  const { data: row } = await admin.from('entitlements').select('trial_end').eq('user_id', user.id).maybeSingle();
  const trialUsed = listed.data.some((item) => item.trial_end != null) || !!row?.trial_end;
  const subscription = await stripe.subscriptions.create({
    customer: customer.id,
    items: [{ price: priceId }],
    trial_period_days: planFromPrice === 'year' && !trialUsed ? 7 : undefined,
    payment_behavior: 'default_incomplete',
    payment_settings: { save_default_payment_method: 'on_subscription' },
    automatic_tax: { enabled: true },
    expand: ['latest_invoice.payment_intent', 'pending_setup_intent'],
    metadata: { user_id: user.id, plan: planFromPrice }
  }, { idempotencyKey });
  const setup = subscription.pending_setup_intent;
  const invoice = subscription.latest_invoice;
  const payment = invoice && typeof invoice !== 'string' ? invoice.payment_intent : null;
  const setupSecret = setup && typeof setup !== 'string' ? setup.client_secret : '';
  const paymentSecret = payment && typeof payment !== 'string' ? payment.client_secret : '';
  const clientSecret = setupSecret || paymentSecret;
  if (!clientSecret) return json({ error: 'intent' }, 502);
  return json({ type: setupSecret ? 'setup' : 'payment', clientSecret });
});
