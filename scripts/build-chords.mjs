import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://pianosonata.app';
const ROOTS = [
  { slug: 'c', es: 'do', en: 'C', esName: 'Do', semi: 0 },
  { slug: 'c-sharp', es: 'do-sostenido', en: 'C♯', esName: 'Do♯', semi: 1 },
  { slug: 'd', es: 're', en: 'D', esName: 'Re', semi: 2 },
  { slug: 'e-flat', es: 'mi-bemol', en: 'E♭', esName: 'Mi♭', semi: 3 },
  { slug: 'e', es: 'mi', en: 'E', esName: 'Mi', semi: 4 },
  { slug: 'f', es: 'fa', en: 'F', esName: 'Fa', semi: 5 },
  { slug: 'f-sharp', es: 'fa-sostenido', en: 'F♯', esName: 'Fa♯', semi: 6 },
  { slug: 'g', es: 'sol', en: 'G', esName: 'Sol', semi: 7 },
  { slug: 'a-flat', es: 'la-bemol', en: 'A♭', esName: 'La♭', semi: 8 },
  { slug: 'a', es: 'la', en: 'A', esName: 'La', semi: 9 },
  { slug: 'b-flat', es: 'si-bemol', en: 'B♭', esName: 'Si♭', semi: 10 },
  { slug: 'b', es: 'si', en: 'B', esName: 'Si', semi: 11 }
];

function midiName(midi, lang) {
  const names = lang === 'es'
    ? ['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','La♭','La','Si♭','Si']
    : ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  return names[((midi % 12) + 12) % 12];
}

function chords() {
  const list = [];
  ROOTS.forEach(function (root) {
    ['major', 'minor'].forEach(function (quality) {
      const minor = quality === 'minor';
      const midis = [0, minor ? 3 : 4, 7].map(function (step) { return 60 + root.semi + step; });
      const black = midis.some(function (midi) { return [1, 3, 6, 8, 10].indexOf(midi % 12) >= 0; });
      list.push({ root: root, minor: minor, midis: midis, black: black, slug: root.slug + '-' + quality });
    });
  });
  return list;
}

function page(chord, lang) {
  const enUrl = ORIGIN + '/guides/chords/' + chord.slug + '.html';
  const esFile = chord.root.es + (chord.minor ? '-menor' : '-mayor');
  const esUrl = ORIGIN + '/es/guias/acordes/' + esFile + '.html';
  const names = chord.midis.map(function (midi) { return midiName(midi, lang); });
  const titleName = lang === 'es'
    ? chord.root.esName + (chord.minor ? ' menor' : ' mayor')
    : chord.root.en + (chord.minor ? ' minor' : ' major');
  const title = (lang === 'es' ? 'Acorde de ' : '') + titleName + (lang === 'es' ? ' — Sonata' : ' chord — Sonata');
  const desc = lang === 'es'
    ? titleName + ' es ' + names.join(', ') + '. Tócalo en el teclado y abre las notas en Sonata.'
    : titleName + ' is ' + names.join(', ') + '. Play it on the keyboard and open the notes in Sonata.';
  const file = lang === 'es' ? 'es/guias/acordes/' + esFile + '.html' : 'guides/chords/' + chord.slug + '.html';
  const url = lang === 'es' ? esUrl : enUrl;
  const other = lang === 'es' ? enUrl : esUrl;
  const home = lang === 'es' ? '/es/guias/' : '/guides/';
  const library = lang === 'es' ? '/es/guias/acordes/' : '/guides/chords/';
  const note = chord.black
    ? (lang === 'es'
      ? 'Este acorde usa una tecla negra. Las lecciones de Sonata practican las blancas, así que el botón abre la app y lo dice. El teclado de esta página sí lo toca.'
      : 'This chord uses a black key. Sonata’s lessons practise the white keys, so the button opens the app and says so. The keyboard on this page still plays the chord.')
    : (lang === 'es'
      ? 'En Sonata estas tres notas se tocan de una en una, que es como la app comprueba una nota.'
      : 'In Sonata these three notes are played one at a time, which is how the app checks a note.');
  const third = lang === 'es'
    ? (chord.minor ? '3 semitonos hasta la tercera menor' : '4 semitonos hasta la tercera mayor')
    : (chord.minor ? '3 semitones to the minor third' : '4 semitones to the major third');
  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${enUrl}">
<link rel="alternate" hreflang="es" href="${esUrl}">
<link rel="alternate" hreflang="x-default" href="${enUrl}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="article">
<meta property="og:image" content="${ORIGIN}/og.png">
<meta name="theme-color" content="#218fe0">
<link rel="icon" href="/icons/favicon.png?v=69">
<link rel="stylesheet" href="/guides/guides.css">
</head>
<body>
<a class="skip" href="#contenido">${lang === 'es' ? 'Saltar al contenido' : 'Skip to content'}</a>
<header class="g-header">
  <a class="logo" href="${lang === 'es' ? '/?lang=es' : '/'}"><img class="logo-mark" src="/icons/icon-192.png?v=69" alt="Sonata" width="34" height="34"> sonata</a>
  <nav aria-label="${lang === 'es' ? 'Guías' : 'Guides'}">
    <a href="${home}">${lang === 'es' ? 'Guías' : 'Guides'}</a>
    <a href="${library}">${lang === 'es' ? 'Acordes' : 'Chords'}</a>
  </nav>
  <p class="lang-pair"><a href="${other}" hreflang="${lang === 'es' ? 'en' : 'es'}">${lang === 'es' ? 'English' : 'Español'}</a></p>
</header>
<main id="contenido" class="wrap">
  <h1>${titleName}</h1>
  <p class="lead">${lang === 'es'
    ? titleName + ' son ' + names.join(', ') + '.'
    : titleName + ' is ' + names.join(', ') + '.'}</p>
  <p>${lang === 'es'
    ? 'Desde ' + names[0] + ' hay ' + third + ', y 7 semitonos hasta ' + names[2] + '.'
    : 'From ' + names[0] + ' it is ' + third + ', and 7 semitones up to ' + names[2] + '.'}</p>
  <p>${lang === 'es'
    ? 'En estado fundamental cerrado, la mano derecha puede usar el pulgar, el corazón y el meñique. La izquierda suele usar 5, 3 y 1. Una mano pequeña o una inversión pide otra digitación.'
    : 'In close root position the right hand can use the thumb, the middle finger and the little finger. The left hand often uses 5, 3 and 1. A small hand or an inversion needs another fingering.'}</p>
  <div class="board" data-notes="${chord.midis.join(',')}" data-fingers="1,3,5" data-names="${lang}"></div>
  <div class="play-row">
    <button type="button" data-play-chord>${lang === 'es' ? 'Tocar ' + titleName : 'Play ' + titleName}</button>
    <a class="btn" href="/app.html?chord=${chord.slug}">${lang === 'es' ? 'Practicar en Sonata' : 'Practise in Sonata'}</a>
  </div>
  <p class="note">${note}</p>
</main>
<footer class="g-footer wrap">
  <p>© 2026 Sonata</p>
  <p><a href="${library}">${lang === 'es' ? 'Todos los acordes' : 'All chords'}</a></p>
</footer>
<script src="/guides/chord.js"></script>
</body>
</html>
`;
  const dest = join(root, file);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, html);
  return { lang: lang, url: url, file: file };
}

function indexPage(list, lang) {
  const enUrl = ORIGIN + '/guides/chords/';
  const esUrl = ORIGIN + '/es/guias/acordes/';
  const url = lang === 'es' ? esUrl : enUrl;
  const items = function (minor) {
    return list.filter(function (chord) { return chord.minor === minor; }).map(function (chord) {
      const href = lang === 'es'
        ? '/es/guias/acordes/' + chord.root.es + (chord.minor ? '-menor' : '-mayor') + '.html'
        : '/guides/chords/' + chord.slug + '.html';
      const label = lang === 'es'
        ? chord.root.esName + (chord.minor ? ' menor' : ' mayor')
        : chord.root.en + (chord.minor ? ' minor' : ' major');
      return '<li><a href="' + href + '">' + label + '</a></li>';
    }).join('');
  };
  const title = lang === 'es' ? 'Biblioteca de acordes — Sonata' : 'Chord library — Sonata';
  const desc = lang === 'es'
    ? 'Las 12 tríadas mayores y las 12 menores, cada una con un teclado que puedes tocar.'
    : 'All 12 major triads and all 12 minor triads, each with a keyboard you can play.';
  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${enUrl}">
<link rel="alternate" hreflang="es" href="${esUrl}">
<link rel="alternate" hreflang="x-default" href="${enUrl}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="article">
<meta property="og:image" content="${ORIGIN}/og.png">
<meta name="theme-color" content="#218fe0">
<link rel="icon" href="/icons/favicon.png?v=69">
<link rel="stylesheet" href="/guides/guides.css">
</head>
<body>
<a class="skip" href="#contenido">${lang === 'es' ? 'Saltar al contenido' : 'Skip to content'}</a>
<header class="g-header">
  <a class="logo" href="${lang === 'es' ? '/?lang=es' : '/'}"><img class="logo-mark" src="/icons/icon-192.png?v=69" alt="Sonata" width="34" height="34"> sonata</a>
  <nav aria-label="${lang === 'es' ? 'Guías' : 'Guides'}"><a href="${lang === 'es' ? '/es/guias/' : '/guides/'}">${lang === 'es' ? 'Guías' : 'Guides'}</a></nav>
  <p class="lang-pair"><a href="${lang === 'es' ? enUrl : esUrl}" hreflang="${lang === 'es' ? 'en' : 'es'}">${lang === 'es' ? 'English' : 'Español'}</a></p>
</header>
<main id="contenido" class="wrap">
  <h1>${lang === 'es' ? 'Biblioteca de acordes' : 'Chord library'}</h1>
  <p class="lead">${desc}</p>
  <div class="chord-grid">
    <section><h2>${lang === 'es' ? 'Mayores' : 'Major'}</h2><ul>${items(false)}</ul></section>
    <section><h2>${lang === 'es' ? 'Menores' : 'Minor'}</h2><ul>${items(true)}</ul></section>
  </div>
</main>
<footer class="g-footer wrap"><p>© 2026 Sonata</p></footer>
</body>
</html>
`;
  const file = lang === 'es' ? 'es/guias/acordes/index.html' : 'guides/chords/index.html';
  writeFileSync(join(root, file), html);
  return url;
}

const list = chords();
const urls = [];
list.forEach(function (chord) {
  urls.push(page(chord, 'en').url);
  urls.push(page(chord, 'es').url);
});
urls.unshift(indexPage(list, 'en'));
urls.unshift(indexPage(list, 'es'));

const block = '  <!-- chord-library -->\n' + urls.map(function (url) {
  return '  <url><loc>' + url + '</loc></url>';
}).join('\n') + '\n  <!-- /chord-library -->\n';
const mapPath = join(root, 'sitemap.xml');
let map = readFileSync(mapPath, 'utf8');
if (map.includes('<!-- chord-library -->')) {
  map = map.replace(/  <!-- chord-library -->[\s\S]*?  <!-- \/chord-library -->\n/, block);
} else {
  map = map.replace('</urlset>', block + '</urlset>');
}
writeFileSync(mapPath, map);
console.log('chords', list.length, 'urls', urls.length);
