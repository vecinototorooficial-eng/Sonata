import Stripe from 'https://esm.sh/stripe@17.7.0?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok');
  const cronSecret = Deno.env.get('CRON_SECRET') || '';
  const given = req.headers.get('x-cron-secret') || '';
  if (!cronSecret || given !== cronSecret) return Response.json({ error: 'forbidden' }, { status: 401 });

  const key = Deno.env.get('RESEND_API_KEY') || '';
  if (!key) return Response.json({ sent: 0, skipped: 'no-resend' });
  const admin = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', { apiVersion: '2024-11-20.acacia' });
  const soon = new Date(Date.now() + 2 * 86400000).toISOString();
  const later = new Date(Date.now() + 3 * 86400000).toISOString();
  const { data: rows } = await admin.from('entitlements').select('*').eq('status', 'trialing').is('reminder_sent_at', null).gte('trial_end', soon).lt('trial_end', later);
  let sent = 0;
  for (const row of rows || []) {
    const { data: userData } = await admin.auth.admin.getUserById(row.user_id);
    const email = userData?.user?.email;
    if (!email) continue;
    const when = new Date(row.trial_end).toLocaleDateString('es');
    if (!row.price_id) continue;
    let price;
    try {
      price = await stripe.prices.retrieve(row.price_id);
    } catch (_error) {
      // If a price lookup fails (e.g. invalid/deleted price), skip this entitlement and keep sending the rest of the batch.
      continue;
    }
    if (!price || typeof price.unit_amount !== 'number' || !price.currency) continue;
    const unitAmount = price.unit_amount;
    const currency = String(price.currency).toUpperCase();
    const money = new Intl.NumberFormat('es', { style: 'currency', currency }).format(unitAmount / 100);
    const period = row.plan === 'month' ? 'mensual' : 'anual';
    const portal = await stripe.billingPortal.sessions.create({
      customer: row.customer_id,
      return_url: 'https://vecinototorooficial-eng.github.io/Sonata/'
    });
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('RESEND_FROM') || 'Sonata <onboarding@resend.dev>',
        to: email,
        subject: 'Tu prueba de Sonata termina en 2 días',
        text: `Hola. El ${when} se cobrará ${money} por la suscripción ${period}. Puedes cancelar cuando quieras: ${portal.url}`
      })
    });
    if (!response.ok) continue;
    await admin.from('entitlements').update({ reminder_sent_at: new Date().toISOString() }).eq('user_id', row.user_id);
    sent += 1;
  }
  return Response.json({ sent });
});
