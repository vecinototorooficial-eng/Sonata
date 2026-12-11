import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const LANGS = ['en', 'pt', 'fr', 'it', 'de'];
const PACK_LANGS = ['pt', 'fr', 'it', 'de'];

function load(lang) {
  const win = {};
  const ctx = {
    window: win,
    localStorage: { getItem: () => lang, setItem() {} },
    document: { readyState: 'loading', addEventListener() {}, getElementById() { return null; } },
    queueMicrotask,
    MutationObserver: class {},
    console
  };
  win.window = win;
  vm.createContext(ctx);
  vm.runInContext(read('i18n-packs.js'), ctx);
  vm.runInContext(read('i18n-landing.js'), ctx);
  vm.runInContext(read('i18n.js').replace('window.SonataI18n={', 'window.__dict=dictionary;window.SonataI18n={'), ctx);
  return win;
}

const en = load('en');
const dictionary = en.__dict;
const packs = en.SONATA_PACKS;
const translators = Object.fromEntries(LANGS.map(lang => [lang, load(lang).SonataI18n.translate]));

// 1. Key parity: every English dictionary entry exists in the four pack languages.
for (const lang of PACK_LANGS) {
  const missing = Object.keys(dictionary).filter(key => !(key in packs[lang]));
  assert.deepEqual(missing, [], `${lang} pack lacks ${missing.length} keys, e.g. ${missing.slice(0, 3).join(' | ')}`);
}
for (const lang of PACK_LANGS) {
  for (const [key, value] of Object.entries(packs[lang])) {
    assert.ok(typeof value === 'string' && value.length > 0, `${lang} has an empty translation for ${key}`);
  }
}

// 2. Static strings that used to stay in Spanish or leak English.
const statics = {
  'Oído y teoría': { en: 'Ear and theory', pt: 'Ouvido e teoria', fr: 'Oreille et théorie', it: 'Orecchio e teoria', de: 'Gehör und Theorie' },
  'Técnica y ritmo': { en: 'Technique and rhythm', pt: 'Técnica e ritmo', fr: 'Technique et rythme', it: 'Tecnica e ritmo', de: 'Technik und Rhythmus' },
  'Dos ritmos': { en: 'Two rhythms', pt: 'Dois ritmos', fr: 'Deux rythmes', it: 'Due ritmi', de: 'Zwei Rhythmen' },
  'Ahora no': { en: 'Not now', pt: 'Agora não', fr: 'Pas maintenant', it: 'Non ora', de: 'Jetzt nicht' },
  'Cofre de temporada': { en: 'Seasonal chest', pt: 'Baú da temporada', fr: 'Coffre de saison', it: 'Forziere stagionale', de: 'Saisontruhe' },
  'Tamaño del texto': { en: 'Text size', pt: 'Tamanho do texto', fr: 'Taille du texte', it: 'Dimensione del testo', de: 'Textgröße' },
  'Gimnasio': { en: 'Gym', pt: 'Ginásio', fr: 'Salle de technique', it: 'Palestra', de: 'Übungsraum' },
  'Modo creativo': { en: 'Create', pt: 'Criar', fr: 'Créer', it: 'Crea', de: 'Kreativ' },
  '🔔 Recordatorio': { en: '🔔 Reminder', pt: '🔔 Lembrete', fr: '🔔 Rappel', it: '🔔 Promemoria', de: '🔔 Erinnerung' },
  '☀️ Misiones diarias': null,
  'Racha de práctica:': { en: 'Practice streak:', pt: 'Sequência de prática:', fr: 'Série de pratique :', it: 'Serie di pratica:', de: 'Übungsserie:' },
  'Tu cuenta se abrió en otro dispositivo. Vuelve a iniciar sesión aquí si quieres usarla en este.': { en: 'Your account was opened on another device. Sign in again here if you want to use it on this one.', pt: 'A tua conta foi aberta noutro dispositivo. Inicia sessão novamente aqui se quiseres usá-la neste.', fr: 'Ton compte a été ouvert sur un autre appareil. Reconnecte-toi ici si tu veux l’utiliser sur celui-ci.', it: 'Il tuo account è stato aperto su un altro dispositivo. Accedi di nuovo qui se vuoi usarlo su questo.', de: 'Dein Konto wurde auf einem anderen Gerät geöffnet. Melde dich hier erneut an, wenn du es auf diesem Gerät nutzen möchtest.' },
  'Solo un dispositivo puede tener la cuenta abierta a la vez: si inicias sesión en otro, este se cierra.': { en: 'Only one device can have the account open at a time: if you sign in on another, this one is signed out.', pt: 'Só um dispositivo pode ter a conta aberta de cada vez: se iniciares sessão noutro, este termina a sessão.', fr: 'Un seul appareil à la fois peut avoir le compte ouvert : si tu te connectes sur un autre, celui-ci est déconnecté.', it: 'Solo un dispositivo alla volta può avere l’account aperto: se accedi da un altro, questo viene disconnesso.', de: 'Das Konto kann immer nur auf einem Gerät geöffnet sein: Wenn du dich auf einem anderen anmeldest, wirst du hier abgemeldet.' },
  'Partitura en clave de sol': { en: 'Treble clef staff', pt: 'Pauta em clave de sol', fr: 'Portée en clé de sol', it: 'Pentagramma in chiave di violino', de: 'Notensystem im Violinschlüssel' }
};
for (const [source, expected] of Object.entries(statics)) {
  for (const lang of LANGS) {
    const out = translators[lang](source);
    if (expected) assert.equal(out, expected[lang], `${lang}: ${source}`);
    else assert.notEqual(out, source, `${lang}: ${source}`);
  }
}

// 3. Dynamic strings with numbers, names and notes translate in all five languages.
const SPANISH_LEFTOVER = /\b(lecciones|días|monedas|cofres?|desbloquearlo|Misión|Ábrelo|Tienes|Faltan|Conseguiste|te avisamos|canciones|Empezar|siguiente|Has|Busca)\b|[ñ¿¡]/;
const dynamic = [
  '3 rondas',
  '2 de 7 lecciones',
  '🏅 3 de 19 insignias desbloqueadas · Se ganan jugando y no cuestan monedas.',
  '🎉 ¡Tienes 2 premios listos para reclamar!',
  'Semana desde el lunes 2026-12-07',
  'Reinician cada día · 2026-12-11',
  'UNIDAD 2 · FUNDAMENTOS',
  'Próximo cofre: Cofre de bronce',
  'Completa 2 lecciones más para desbloquearlo.',
  'Se desbloquea al completar 4 lecciones',
  'Conseguiste 21 XP y 15 monedas',
  '🔒 Faltan 12 días de práctica',
  '900 · 12 DÍAS',
  '450 · COMPRAR',
  '✓ ¡Correcto! Tarde: llegó 120 ms después del pulso. La compensación guardada es 40 ms.',
  '✕ Has tocado Mi. Busca Sol.',
  'La prueba te sitúa en Tus primeras notas. Las lecciones anteriores siguen disponibles.',
  'Acorde de Do mayor',
  'Premium cuesta 7,99 € al mes o 49,99 € al año. La prueba de 7 días es solo del plan anual y termina el 2026-12-18.',
  'Para cancelar, abre Perfil y pulsa Cancelar suscripción. Es un solo toque. Si lo haces antes del 2026-12-18, el año no se cobra.',
  'Suscripción cancelada. El año que empezaría el 2026-12-18 no se cobra.',
  'Tu siguiente lección es Encuentra el Do.',
  'Progreso de Superpianista',
  'Necesitas 14 días de práctica para desbloquear esta skin.',
  '¡Has comprado Clásico!',
  'Clásico equipada en tu piano.',
  '¡Insignia Primera nota equipada!',
  'Fácil · Clásica · Derecha',
  '¡Misión completada! +20 monedas',
  'Racha del cofre: 3 días. Ábrelo una vez al día. Si falta un día, el cofre vuelve a bronce y lo que ya tienes se queda.',
  'Repetición 2 de 3',
  'Ruido de la sala: bajo',
  '7 días con todo desbloqueado. Después, €49.99 al año o €7.99 al mes. El día 5 te avisamos.',
  'Las 3 unidades y las 91 canciones',
  'Sin cuenta para seguir con la unidad 1 y 20 canciones',
  'Empezar prueba de 7 días',
  'Tocar Mi',
  'Secuencia musical; nota actual Sol',
  'Partitura en clave de sol: nota Do'
];
// Identical output is correct where the two languages share the wording.
const SAME = new Set(['pt|3 rondas', 'pt|Tocar Mi', 'pt|Fácil · Clásica · Derecha', 'pt|450 · COMPRAR']);
for (const source of dynamic) {
  for (const lang of LANGS) {
    const out = translators[lang](source);
    if (!SAME.has(`${lang}|${source}`)) assert.notEqual(out, source, `${lang} left "${source}" untranslated`);
    assert.doesNotMatch(out, SPANISH_LEFTOVER, `${lang} kept Spanish in "${out}"`);
  }
}
assert.equal(translators.fr('3 rondas'), '3 manches');
assert.equal(translators.de('900 · 12 DÍAS'), '900 · 12 TAGE');
assert.equal(translators.pt('Conseguiste 21 XP y 15 monedas'), 'Ganhaste 21 XP e 15 moedas');
assert.equal(translators.it('Acorde de Do mayor'), 'Accordo di Do maggiore');
assert.equal(translators.de('Acorde de Do menor'), 'Do-Moll-Akkord');
assert.equal(translators.en('Tocar Mi'), 'Play Mi');

// 4. The lookup is language aware for the paywall, no personal or company legal name ships in any translation, and Spanish is untouched.
assert.equal(translators.de('Empezar prueba de 7 días'), '7 Tage Testphase starten');
for (const lang of PACK_LANGS) {
  for (const [key, value] of Object.entries(packs[lang])) assert.ok(!/Valdivieso|Nyserra/.test(key + value), `${lang} ships a legal name in ${key.slice(0, 40)}`);
}
assert.ok(!/Valdivieso|Nyserra/.test(read('i18n.js')), 'i18n.js ships a legal name');
const es = load('es').SonataI18n.translate;
assert.equal(es('Oído y teoría'), 'Oído y teoría');

// 5. No stray brand names inside the app UI sources.
for (const file of ['app.js', 'app.html', 'i18n.js', 'i18n-packs.js', 'music.js']) {
  assert.doesNotMatch(read(file).replace(/Si activas una suscripción[^"]*José Valdivieso[^"]*"/g, ''), /Nyserra/, `${file} mentions Nyserra`);
}
const appJs = read('app.js');
assert.doesNotMatch(appJs, /José Valdivieso/);

// 6. Text that used to be concatenated in one node is now split so each piece translates.
assert.match(appJs, /<span>\$\{state\.streak===1\?'día':'días'\}<\/span>\. <span>/);
assert.match(appJs, /const meta=`<span>\$\{GRADE_LABEL\[song\.grade\]/);

// 7. Service worker cache bump.
assert.match(read('service-worker.js'), /sonata-mvp-v78/);
console.log('i18n coverage ok');
