/* Public config only. payments stays false until checkout accounts exist.
   The flag name matches the premium checkout branch. No secret keys belong here. */
window.SONATA_CONFIG = Object.assign({
  accounts: false,
  payments: false,
  trialDays: 7,
  prices: {
    month: { amount: 799 },
    year: { amount: 4999 }
  }
}, window.SONATA_CONFIG || {});
