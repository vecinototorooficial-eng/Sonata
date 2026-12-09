import Stripe from 'https://esm.sh/stripe@17.7.0?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

// Stripe does not include a Supabase JWT; disable Supabase JWT verification for this endpoint.
export const config = { verify_jwt: false };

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
  const price = subscription.items?.data?.[0]?.price;
  const item = subscription.items?.data?.[0] as any;
  const currentPeriodEndSec = (subscription as any).current_period_end ?? item?.current_period_end;
  const { error } = await admin.from('entitlements').upsert({
    user_id: userId,
    status: subscription.status,
    plan: price?.recurring?.interval === 'month' ? 'month' : 'year',
    customer_id: String(subscription.customer),
    subscription_id: subscription.id,
    price_id: price?.id || '',
    trial_end: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null,
    current_period_end: currentPeriodEndSec ? new Date(currentPeriodEndSec * 1000).toISOString() : null,
    updated_at: new Date().toISOString()
  });
  if (error) return new Response('retry', { status: 500 });
  return new Response('ok');
});
