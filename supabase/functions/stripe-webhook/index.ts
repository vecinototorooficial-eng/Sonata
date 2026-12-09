import Stripe from 'https://esm.sh/stripe@17.7.0?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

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
  const price = subscription.items.data[0]?.price;
  await admin.from('entitlements').upsert({
    user_id: userId,
    status: subscription.status,
    plan: price?.recurring?.interval === 'month' ? 'month' : 'year',
    customer_id: String(subscription.customer),
    subscription_id: subscription.id,
    price_id: price?.id || '',
    trial_end: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null,
    current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
    updated_at: new Date().toISOString()
  });
  return new Response('ok');
});
