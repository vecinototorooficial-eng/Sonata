import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const app = read('app.js');

// Pull the real panel builder out of app.js.
const match = app.match(/  function payPanelLeft\([\s\S]*?\n  }\n/);
assert.ok(match, 'payPanelLeft exists');
const clean = value => String(value).replace(/[<>&"']/g, '');
const payPanelLeft = new Function('clean', `${match[0]}; return payPanelLeft;`)(clean);
const offer = { month: '7,99 €', year: '49,99 €', perMonth: '4,17 €' };
const args = { offer, days: 7, remind: 5 };
const text = html => html.replace(/<[^>]+>/g, '|').split('|').map(part => part.trim()).filter(Boolean);

const annualTrial = payPanelLeft({ ...args, yearly: true, trial: true });
const annualNoTrial = payPanelLeft({ ...args, yearly: true, trial: false });
const monthly = payPanelLeft({ ...args, yearly: false, trial: true });
const monthlyNoTrial = payPanelLeft({ ...args, yearly: false, trial: false });

// 1. Annual with trial: free week, per-month price, renewal and 3-step timeline.
assert.deepEqual(text(annualTrial), ['7 días gratis, después', '4,17 €', '/mes', 'Se renueva por 49,99 €.', 'Así funciona tu prueba gratis', 'Hoy', 'Sin cargos', 'Día 5', 'Recibes un recordatorio', 'Día 7', 'Pagas 49,99 €']);
// 2. Annual without trial: charges the yearly price today, never the monthly one.
assert.deepEqual(text(annualNoTrial), ['Hoy pagas 49,99 €.', 'Se renueva cada año.']);
assert.ok(!annualNoTrial.includes('7,99'));
assert.ok(!annualNoTrial.includes('prueba'));
// 3. Monthly (a trial never applies to it).
assert.deepEqual(text(monthly), ['Hoy pagas 7,99 €.', 'Se renueva cada mes.']);
assert.equal(monthly, monthlyNoTrial);
// The "Facturación …" header is printed once, above the panel, not again inside it.
for (const html of [annualTrial, annualNoTrial, monthly]) assert.ok(!html.includes('Facturación'));
assert.match(app, /<p>\$\{yearly\?'Facturación anual':'Facturación mensual'\}<\/p>\$\{left\}/);
assert.match(app, /const left=payPanelLeft\(\{yearly,trial,offer,days,remind\}\);/);

// 4. Every case is translated in all six languages.
const LANGS = ['es', 'en', 'pt', 'fr', 'it', 'de'];
function load(lang) {
  const win = {};
  const ctx = { window: win, localStorage: { getItem: () => lang, setItem() {} }, document: { readyState: 'loading', addEventListener() {}, getElementById() { return null; } }, queueMicrotask, MutationObserver: class {}, console };
  win.window = win;
  vm.createContext(ctx);
  vm.runInContext(read('i18n-packs.js'), ctx);
  vm.runInContext(read('i18n-landing.js'), ctx);
  vm.runInContext(read('i18n.js'), ctx);
  return win.SonataI18n.translate;
}
const expected = {
  'Se renueva cada año.': { es: 'Se renueva cada año.', en: 'Renews every year.', pt: 'Renova todos os anos.', fr: 'Se renouvelle chaque année.', it: 'Si rinnova ogni anno.', de: 'Verlängert sich jedes Jahr.' },
  'Se renueva cada mes.': { es: 'Se renueva cada mes.', en: 'Renews every month.', pt: 'Renova todos os meses.', fr: 'Se renouvelle chaque mois.', it: 'Si rinnova ogni mese.', de: 'Verlängert sich jeden Monat.' },
  'Hoy pagas 49,99 €.': { es: 'Hoy pagas 49,99 €.', en: 'You pay 49,99 € today.', pt: 'Hoje pagas 49,99 €.', fr: 'Tu paies 49,99 € aujourd’hui.', it: 'Oggi paghi 49,99 €.', de: 'Heute zahlst du 49,99 €.' },
  'Hoy pagas 7,99 €.': { es: 'Hoy pagas 7,99 €.', en: 'You pay 7,99 € today.', pt: 'Hoje pagas 7,99 €.', fr: 'Tu paies 7,99 € aujourd’hui.', it: 'Oggi paghi 7,99 €.', de: 'Heute zahlst du 7,99 €.' },
  'Facturación anual': { es: 'Facturación anual', en: 'Billed yearly', pt: 'Faturação anual', fr: 'Facturation annuelle', it: 'Fatturazione annuale', de: 'Jährliche Abrechnung' },
  'Facturación mensual': { es: 'Facturación mensual', en: 'Billed monthly', pt: 'Faturação mensal', fr: 'Facturation mensuelle', it: 'Fatturazione mensile', de: 'Monatliche Abrechnung' }
};
for (const lang of LANGS) {
  const translate = load(lang);
  for (const [source, byLang] of Object.entries(expected)) {
    const out = translate(source);
    if (lang === 'es') assert.equal(out, source);
    else assert.ok(out && out !== source, `${lang}: "${source}" is translated`);
    if (!/^(Facturación|Hoy)/.test(source) || lang === 'es' || lang === 'en') assert.equal(out, byLang[lang], `${lang}: ${source}`);
  }
  if (lang !== 'es') {
    for (const html of [annualNoTrial, monthly]) for (const part of text(html)) assert.notEqual(translate(part), part, `${lang}: "${part}" must not stay in Spanish`);
  }
}

console.log('checkout copy tests ok');
