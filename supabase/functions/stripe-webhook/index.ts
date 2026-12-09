import Stripe from 'https://esm.sh/stripe@17.7.0?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

// Stripe does not include a Supabase JWT. supabase/config.toml sets verify_jwt = false.
export const config = { verify_jwt: false };

function unixToIso(value: unknown) {
  const stamp = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  if (!stamp) return null;
  const date = new Date(stamp * 1000);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

Deno.serve(async (req) => {
  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', { apiVersion: '2024-11-20.acacia' });
  const signature = req.headers.get('stripe-signature') || '';
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, Deno.env.get('STRIPE_WEBHOOK_SECRET') || '');
  } catch (_error) {
    return new Response('invalid', { status: 400 });
  }
  if (!event.type.startsWith('customer.subscription.')) return new Response('ok');
  const subscription = event.data.object as Stripe.Subscription;
  const userId = subscription.metadata?.user_id;
  if (!userId) return new Response('ok');
  const admin = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
  const item = subscription.items?.data?.[0] as { current_period_end?: number; price?: Stripe.Price } | undefined;
  const price = item?.price;
  const onSubscription = (subscription as { current_period_end?: number }).current_period_end;
  const awaitingCard = !subscription.default_payment_method && !!subscription.pending_setup_intent;
  const status = awaitingCard && (subscription.status === 'trialing' || subscription.status === 'active') ? 'incomplete' : subscription.status;
  const { error } = await admin.from('entitlements').upsert({
    user_id: userId,
    status,
    plan: price?.recurring?.interval === 'month' ? 'month' : 'year',
    customer_id: String(subscription.customer),
    subscription_id: subscription.id,
    price_id: price?.id || '',
    trial_end: awaitingCard ? null : unixToIso(subscription.trial_end),
    current_period_end: unixToIso(onSubscription) || unixToIso(item?.current_period_end),
    updated_at: new Date().toISOString()
  });
  if (error) return new Response('retry', { status: 500 });
  return new Response('ok');
});
