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

function allowedPrices() {
  const extra = (Deno.env.get('STRIPE_PRICE_ALLOWLIST') || '').split(',');
  return new Set([Deno.env.get('STRIPE_PRICE_MONTH') || '', Deno.env.get('STRIPE_PRICE_YEAR') || '', ...extra]
    .map((item) => item.trim())
    .filter((item) => item.startsWith('price_')));
}

function priceOf(subscription: Stripe.Subscription) {
  const price = subscription.items?.data?.[0]?.price;
  return typeof price === 'string' ? price : price?.id || '';
}

function awaitingCard(subscription: Stripe.Subscription) {
  return !subscription.default_payment_method && !!subscription.pending_setup_intent;
}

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

function subscriptionPriceId(subscription: Stripe.Subscription): string {
  const item = subscription.items?.data?.[0];
  const price = item?.price;
  if (!price) return '';
  if (typeof price === 'string') return price;
  return price.id || '';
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
  const plan = payload.plan === 'month' ? 'month' : 'year';
  const allowed = allowedPrices();
  const fallback = plan === 'month' ? (Deno.env.get('STRIPE_PRICE_MONTH') || '') : (Deno.env.get('STRIPE_PRICE_YEAR') || '');
  const priceId = String(payload.priceId || fallback);
  if (!allowed.has(priceId)) return json({ error: 'price' }, 400);
  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', { apiVersion: '2024-11-20.acacia' });
  const stripePrice = await stripe.prices.retrieve(priceId);
  if (stripePrice.recurring?.interval !== plan) return json({ error: 'plan' }, 400);
  const existing = await stripe.customers.list({ email: user.email, limit: 1 });
  const customer = existing.data[0] || await stripe.customers.create({
    email: user.email,
    metadata: { user_id: user.id }
  });
  const listed = await stripe.subscriptions.list({ customer: customer.id, status: 'all', limit: 20 });
  const openSamePrice = listed.data.find((item) => OPEN.has(item.status) && subscriptionPriceId(item) === priceId);
  if (openSamePrice) {
    const current = await stripe.subscriptions.retrieve(openSamePrice.id, {
      expand: ['latest_invoice.payment_intent', 'pending_setup_intent']
    });
    const unfinished = current.status === 'incomplete' || awaitingCard(current);
    if (unfinished && priceOf(current) === priceId) {
      const reused = intentFrom(current);
      if (!reused) return json({ error: 'intent' }, 502);
      return json(reused);
    }
    if (unfinished) await stripe.subscriptions.cancel(current.id);
    else return json({ error: 'subscribed' }, 409);
  }
  const others = listed.data.filter((item) => OPEN.has(item.status) && subscriptionPriceId(item) !== priceId);
  const abandoned = (item: Stripe.Subscription) => item.status === 'incomplete' || (item.status === 'trialing' && !item.default_payment_method) || awaitingCard(item);
  const settledOther = others.find((item) => !abandoned(item));
  if (settledOther) return json({ error: 'subscribed' }, 409);
  for (const item of others) {
    if (abandoned(item)) await stripe.subscriptions.cancel(item.id);
  }
  const admin = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
  const { data: row } = await admin.from('entitlements').select('status,trial_end').eq('user_id', user.id).maybeSingle();
  const trialUsed = listed.data.some((item) => item.trial_end != null && !!item.default_payment_method)
    || (!!row?.trial_end && !(row.status==='incomplete'));
  const subscription = await stripe.subscriptions.create({
    customer: customer.id,
    items: [{ price: priceId }],
    trial_period_days: plan === 'year' && !trialUsed ? 7 : undefined,
    trial_settings: { end_behavior: { missing_payment_method: 'cancel' } },
    payment_behavior: 'default_incomplete',
    payment_settings: { save_default_payment_method: 'on_subscription' },
    automatic_tax: { enabled: true },
    expand: ['latest_invoice.payment_intent', 'pending_setup_intent'],
    metadata: { user_id: user.id, plan }
  }, { idempotencyKey: `sonata-${user.id}-${plan}-${listed.data.length}` });
  const created = intentFrom(subscription);
  if (!created) return json({ error: 'intent' }, 502);
  return json(created);
});
