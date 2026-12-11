# Pagos de Sonata

Los cobros salen a nombre de **José Valdivieso**, como persona física. No uses una sociedad para esta cuenta de Stripe.

Mientras `payments` sea `false` en `config.js`, la aplicación no muestra el checkout y no llama a Stripe.

## Cuenta de Stripe

1. Crea la cuenta de Stripe como **particular / autónomo** (individual o sole proprietor), a nombre de José Valdivieso.
2. Activa **Stripe Tax** para servicios digitales en la UE y Noruega. Los precios de `config.js` son los que ve el alumno y deben ser **con impuestos incluidos**.
3. Crea dos precios recurrentes:
   - Mensual: 7,99 € (`prices.month.amount` es `799` céntimos). Este plan **no** lleva prueba.
   - Anual: 49,99 € (`prices.year.amount` es `4999`). Este plan lleva **7 días de prueba**.
4. Copia cada `price_...` a `prices.month.priceId` y `prices.year.priceId`.
5. Si quieres mostrar otra moneda (por ejemplo NOK), añade importes en `currencyOptions`. Si no, se usa EUR.
6. Copia la clave publicable `pk_...` a `stripePublishableKey`. La clave secreta no va en `config.js`.

## Supabase

1. Crea el proyecto y ejecuta `supabase/migrations/20261209120000_entitlements.sql`.
2. Despliega las funciones `create-subscription`, `stripe-webhook` y `send-trial-reminders`.
3. Secretos de las funciones: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_PRICE_MONTH`, `STRIPE_PRICE_YEAR` y `CRON_SECRET`. Los dos precios son los mismos `price_...` que `config.js`. Si una moneda de `currencyOptions` tiene su propio precio, pon ese `price_...` en `monthPriceId` y `yearPriceId` y añádelo a `STRIPE_PRICE_ALLOWLIST` (ids separados por comas). Cualquier otro precio se rechaza. La prueba de 7 días solo se aplica al precio anual, y solo si esa persona no la ha usado. `RESEND_API_KEY` y `RESEND_FROM` solo si quieres el correo del día 5. Si falta la clave, el recordatorio no envía nada. `RESEND_FROM` tiene que ser un remitente verificado en Resend.
4. Webhook de Stripe: `https://<proyecto>.supabase.co/functions/v1/stripe-webhook` con los eventos `customer.subscription.created`, `customer.subscription.updated` y `customer.subscription.deleted`. `supabase/config.toml` deja esta función sin JWT, porque Stripe no envía uno: la firma del webhook es la comprobación. El periodo se lee de la suscripción o, si Stripe lo manda solo en la línea, de esa línea.
5. Programa el recordatorio una vez al día, hacia el día 5 de una prueba de 7 días (dos días antes del cargo). El SQL de ejemplo está al final de la migración. La llamada lleva la cabecera `x-cron-secret` con `CRON_SECRET`. Sin ese secreto la función no envía nada. El correo incluye la fecha de fin y un enlace al portal de cliente.

## Valores de `config.js`

| Campo | Qué poner |
| --- | --- |
| `payments` | `true` solo cuando Stripe y las funciones respondan |
| `merchantLegalName` | `Sonata`. Es el nombre del mandato de pago. El responsable legal sigue siendo José Valdivieso en privacidad y términos. |
| `contactEmail` | El correo de privacidad y pagos. En producción es `hello@pianosonata.app`. |
| `stripePublishableKey` | `pk_...` |
| `subscriptionUrl` | URL de `create-subscription` |
| `checkoutUrl` | URL de Checkout alojado, solo si `hostedCheckout` es `true` |
| `hostedCheckout` | `false` para el formulario dentro de la app. `true` redirige a Stripe |
| `prices.month.amount` / `priceId` | `799` y el precio mensual |
| `prices.year.amount` / `priceId` | `4999` y el precio anual |
| `currency` | `EUR` |
| `trialDays` | `7` |
| `reminderDay` | `5` |

`supabaseAnonKey` y `supabaseUrl` son públicos. `STRIPE_SECRET_KEY`, `STRIPE_PRICE_MONTH`, `STRIPE_PRICE_YEAR`, `CRON_SECRET` y `RESEND_API_KEY` solo viven en los secretos de Supabase. La app lee la fila `entitlements` de la persona que ha iniciado sesión: una renovación alarga el acceso y una cancelación o un `past_due` lo quitan. Sin sesión no hay Premium.
