/* Public config only. No secret keys belong in this file. */
window.SONATA_CONFIG = Object.assign({
  accounts: true,
  payments: true,
  merchantLegalName: 'José Valdivieso',
  contactEmail: 'hello@pianosonata.app',
  currency: 'EUR',
  trialDays: 7,
  reminderDay: 5,
  hostedCheckout: false,
  supabaseUrl: 'https://wltwdahpfjqkelsfpaee.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndsdHdkYWhwZmpxa2Vsc2ZwYWVlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5ODA5OTIsImV4cCI6MjExMjU1Njk5Mn0.YOaLtLGY4X3eCPYeoNImFn7nz8oskzUwsKMJ6OU3Iy0',
  stripePublishableKey: 'pk_live_51UlRPn4roxdgnx6WE3D0BZWkVx4DsO3NUOHt9NCGs7r19USUQ57qeLLS6vNYwide7Jr819XTtS24qSz9pzrcla5S0083xRMMPX',
  subscriptionUrl: 'https://wltwdahpfjqkelsfpaee.supabase.co/functions/v1/create-subscription',
  checkoutUrl: '',
  prices: {
    month: { amount: 799, priceId: 'price_1UlRbC4roxdgnx6W0BD5dpB5' },
    year: { amount: 4999, priceId: 'price_1UlRbE4roxdgnx6W1ditH4q2' }
  },
  currencyOptions: {}
}, window.SONATA_CONFIG || {});
