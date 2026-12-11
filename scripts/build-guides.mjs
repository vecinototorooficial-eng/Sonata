import { mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://pianosonata.app';

const pages = [
  {
    en: {
      file: 'guides/index.html',
      url: ORIGIN + '/guides/',
      title: 'Piano guides — Sonata',
      desc: 'Short piano guides from Sonata: chords, hand position, the staff, and the first steps in the app.',
      h1: 'Piano guides',
      lead: 'Four short pages. They describe what the app teaches, and nothing past that.',
      html: `<div class="cards">
        <a class="card" href="/guides/piano-chords.html"><strong>Piano chords</strong><span>What a chord is, how to count one, a simple fingering, inversions, two progressions, and seventh chords.</span></a>
        <a class="card" href="/guides/hand-position.html"><strong>Hand position</strong><span>How to sit, a curved hand, and the five-finger C position used in Sonata.</span></a>
        <a class="card" href="/guides/reading-sheet-music.html"><strong>Reading sheet music</strong><span>The treble staff, middle C, and the note values Sonata introduces.</span></a>
        <a class="card" href="/guides/first-steps.html"><strong>First steps</strong><span>Open the app, choose how you play, and where a placement test can start you.</span></a>
        <a class="card" href="/guides/chords/"><strong>Chord library</strong><span>All 12 major triads and all 12 minor triads, each with a keyboard you can play.</span></a>
      </div>`
    },
    es: {
      file: 'es/guias/index.html',
      url: ORIGIN + '/es/guias/',
      title: 'Guías de piano — Sonata',
      desc: 'Guías cortas de Sonata: acordes, posición de la mano, el pentagrama y los primeros pasos en la app.',
      h1: 'Guías de piano',
      lead: 'Cuatro páginas cortas. Describen lo que la app enseña, y no van más allá.',
      html: `<div class="cards">
        <a class="card" href="/es/guias/acordes-de-piano.html"><strong>Acordes de piano</strong><span>Qué es un acorde, cómo contarlo, una digitación simple, inversiones, dos progresiones y los acordes de séptima.</span></a>
        <a class="card" href="/es/guias/posicion-de-las-manos.html"><strong>Posición de las manos</strong><span>Cómo sentarte, la mano curva y la posición de Do de cinco dedos que usa Sonata.</span></a>
        <a class="card" href="/es/guias/leer-partituras.html"><strong>Leer partituras</strong><span>El pentagrama en clave de sol, el Do central y las figuras que presenta Sonata.</span></a>
        <a class="card" href="/es/guias/primeros-pasos.html"><strong>Primeros pasos</strong><span>Abre la app, elige cómo tocar y dónde puede situarte la prueba de nivel.</span></a>
        <a class="card" href="/es/guias/acordes/"><strong>Biblioteca de acordes</strong><span>Las 12 tríadas mayores y las 12 menores, cada una con un teclado que puedes tocar.</span></a>
      </div>`
    }
  },
  {
    en: {
      file: 'guides/piano-chords.html',
      url: ORIGIN + '/guides/piano-chords.html',
      title: 'Piano chords: build a triad — Sonata',
      desc: 'A piano chord is notes played together. Count a major or minor triad, use a 1-3-5 fingering, and see inversions and two progressions.',
      h1: 'Piano chords',
      lead: 'A chord is notes played at the same time. This page builds a three-note chord and names what changes when you turn it over.',
      html: `<h2>What a chord is</h2>
      <p>A chord is a set of notes sounded together. On the piano that often means three notes, called a triad. You can also play the notes one after another. It is still the same chord. It is just broken up.</p>
      <h2>Build one by counting</h2>
      <p>Start on the root, the note the chord is named after. A semitone is the distance from one key to the very next key, black keys included.</p>
      <ul>
        <li>A major triad is the root, the key 4 semitones higher, and the key 7 semitones higher. From C (Do) that is E (Mi) and G (Sol). C, E and G are C major.</li>
        <li>A minor triad uses 3 semitones for the middle note, and the same 7 for the top. From C that middle note is E♭. C, E♭ and G are C minor.</li>
      </ul>
      <p>The same count works from any key. The numbers 1, 3 and 5 are the names of those chord notes: 1 is the root, 3 is the third, 5 is the fifth. They are not finger numbers.</p>
      <h2>Fingers 1, 3 and 5</h2>
      <p>In a close root-position triad near the middle of the keyboard, a usual right-hand fingering puts the thumb on 1, the middle finger on 3, and the little finger on 5. The left hand often puts finger 5 on the root, 3 on the third, and the thumb on the fifth.</p>
      <div class="keys" role="img" aria-label="C major in close position: thumb on C, middle finger on E, little finger on G.">
        <span class="on">C<b>1</b></span><span>D</span><span class="on">E<b>3</b></span><span>F</span><span class="on">G<b>5</b></span><span>A</span><span>B</span><span>C</span>
      </div>
      <p>That shape is a starting point for this kind of chord. A wider spacing, a small hand, or an inversion needs a different fingering. In Sonata, when a lesson wants a finger, that finger is coloured on the key.</p>
      <h2>Inversions</h2>
      <p>An inversion keeps the same notes and changes which one is lowest.</p>
      <ul>
        <li>Root position: the root is lowest. C major can be C, E, G.</li>
        <li>First inversion: the third is lowest. C major can be E, G, C.</li>
        <li>Second inversion: the fifth is lowest. C major can be G, C, E.</li>
      </ul>
      <h2>Two progressions</h2>
      <p>A progression is chords in a row. In C major, one sequence is C, G, A minor, F. As scale degrees that is I, V, vi, IV. Another short one is C, F, G, C: I, IV, V, I. These are examples you can play. They are not a rule for every song.</p>
      <h2>Seventh chords</h2>
      <p>A seventh chord adds a fourth note, a seventh above the root. A dominant seventh on G is G, B, D and F: the major triad, plus the note 10 semitones above G. You will also meet a major seventh (one semitone higher than that) and a minor seventh on a minor triad. This page stops at the name and one example. It does not list every seventh chord.</p>
      <p class="note">Each major and minor triad has <a href="/guides/chords/">its own page</a> with a keyboard you can play. White-key chords also open as three notes in Sonata. A chord with a black key still links to the app, which says the lessons drill the white keys.</p>`
    },
    es: {
      file: 'es/guias/acordes-de-piano.html',
      url: ORIGIN + '/es/guias/acordes-de-piano.html',
      title: 'Acordes de piano: forma una tríada — Sonata',
      desc: 'Un acorde de piano son notas a la vez. Cuenta una tríada mayor o menor, usa la digitación 1-3-5 y mira inversiones y dos progresiones.',
      h1: 'Acordes de piano',
      lead: 'Un acorde son notas que suenan a la vez. Esta página construye un acorde de tres notas y dice qué cambia al darle la vuelta.',
      html: `<h2>Qué es un acorde</h2>
      <p>Un acorde es un grupo de notas que suenan juntas. En el piano suele ser de tres notas: una tríada. También puedes tocarlas una detrás de otra. Sigue siendo el mismo acorde, solo que separado.</p>
      <h2>Constrúyelo contando</h2>
      <p>Empieza en la fundamental, la nota que da nombre al acorde. Un semitono es la distancia hasta la tecla siguiente, contando las negras.</p>
      <ul>
        <li>Una tríada mayor es la fundamental, la tecla 4 semitonos más aguda y la tecla 7 semitonos más aguda. Desde Do (C) son Mi (E) y Sol (G). Do, Mi y Sol son Do mayor.</li>
        <li>Una tríada menor usa 3 semitonos para la nota del medio y los mismos 7 para la de arriba. Desde Do, la del medio es Mi bemol. Do, Mi bemol y Sol son Do menor.</li>
      </ul>
      <p>La misma cuenta vale desde cualquier tecla. Los números 1, 3 y 5 nombran esas notas del acorde: 1 es la fundamental, 3 la tercera y 5 la quinta. No son números de dedo.</p>
      <h2>Dedos 1, 3 y 5</h2>
      <p>En una tríada cerrada en estado fundamental, cerca del centro del teclado, una digitación habitual de la mano derecha pone el pulgar en el 1, el corazón en el 3 y el meñique en el 5. La izquierda suele poner el dedo 5 en la fundamental, el 3 en la tercera y el pulgar en la quinta.</p>
      <div class="keys" role="img" aria-label="Do mayor en posición cerrada: pulgar en Do, corazón en Mi, meñique en Sol.">
        <span class="on">Do<b>1</b></span><span>Re</span><span class="on">Mi<b>3</b></span><span>Fa</span><span class="on">Sol<b>5</b></span><span>La</span><span>Si</span><span>Do</span>
      </div>
      <p>Esa forma es un punto de partida para este tipo de acorde. Una distancia mayor, una mano pequeña o una inversión piden otra digitación. En Sonata, cuando una lección pide un dedo, ese dedo se colorea sobre la tecla.</p>
      <h2>Inversiones</h2>
      <p>Una inversión conserva las mismas notas y cambia cuál queda abajo.</p>
      <ul>
        <li>Estado fundamental: la fundamental está abajo. Do mayor puede ser Do, Mi, Sol.</li>
        <li>Primera inversión: la tercera está abajo. Do mayor puede ser Mi, Sol, Do.</li>
        <li>Segunda inversión: la quinta está abajo. Do mayor puede ser Sol, Do, Mi.</li>
      </ul>
      <h2>Dos progresiones</h2>
      <p>Una progresión son acordes seguidos. En Do mayor, una secuencia es Do, Sol, La menor, Fa. En grados de la escala es I, V, vi, IV. Otra corta es Do, Fa, Sol, Do: I, IV, V, I. Son ejemplos que puedes tocar. No son una regla para todas las canciones.</p>
      <h2>Acordes de séptima</h2>
      <p>Un acorde de séptima añade una cuarta nota, una séptima por encima de la fundamental. La séptima de dominante sobre Sol es Sol, Si, Re y Fa: la tríada mayor, más la nota que está 10 semitonos por encima de Sol. También verás una séptima mayor (un semitono más aguda que esa) y una séptima menor sobre una tríada menor. Esta página se queda en el nombre y en un ejemplo. No enumera todos los acordes de séptima.</p>
      <p class="note">Cada tríada mayor y menor tiene <a href="/es/guias/acordes/">su propia página</a> con un teclado que puedes tocar. Los acordes de teclas blancas también se abren como tres notas en Sonata. Un acorde con tecla negra sigue enlazando a la app, que explica que las lecciones practican las blancas.</p>`
    }
  },
  {
    en: {
      file: 'guides/hand-position.html',
      url: ORIGIN + '/guides/hand-position.html',
      title: 'Hand position at the piano — Sonata',
      desc: 'A level wrist, curved fingers, and the five-finger C position Sonata uses before the hand has to move.',
      h1: 'Hand position',
      lead: 'The hand needs a shape it can move from. This is the shape Sonata uses at the start, not a rule for every piece.',
      html: `<h2>Sit so the arm can reach</h2>
      <p>Sit where your forearm can reach the keys without the shoulder climbing toward your ear. A useful check is a wrist roughly level with the back of the hand, not collapsed downward and not cocked up. Fingers stay gently curved. The thumb plays on its side, not flat on the nail.</p>
      <p>This is a playing position, not a medical instruction. If a position hurts, stop and change it.</p>
      <h2>Five fingers in C</h2>
      <p>A five-finger position covers five neighbouring white keys. In C position the right-hand thumb sits on middle C (Do), and fingers 2, 3, 4 and 5 sit on D, E, F and G. The left hand can use the same letter names an octave lower: little finger on C, thumb on G.</p>
      <p>Sonata’s lesson “C position” uses this shape. The notes are C, D, E, F and G, and back again.</p>
      <h2>When the hand moves</h2>
      <p>When a piece leaves those five keys, the hand has to move. The thumb can pass under the fingers, or the whole hand can shift. The guide in a Sonata lesson shows the finger for the note you are about to play. It is a suggestion for that step. It is not a fingering for every score you will ever open.</p>
      <p><a href="/app.html">Open Sonata</a> and start from the home screen. If you already know this position, the placement test can send you to the C-position lesson instead of the first white-key drills.</p>`
    },
    es: {
      file: 'es/guias/posicion-de-las-manos.html',
      url: ORIGIN + '/es/guias/posicion-de-las-manos.html',
      title: 'Posición de las manos en el piano — Sonata',
      desc: 'Muñeca a nivel, dedos curvados y la posición de Do de cinco dedos que Sonata usa antes de mover la mano.',
      h1: 'Posición de las manos',
      lead: 'La mano necesita una forma desde la que pueda moverse. Es la forma que Sonata usa al principio, no una regla para todas las piezas.',
      html: `<h2>Siéntate de modo que el brazo llegue</h2>
      <p>Siéntate donde el antebrazo alcance las teclas sin que el hombro suba hacia la oreja. Una comprobación útil es la muñeca más o menos al nivel del dorso de la mano, ni caída ni levantada. Los dedos se quedan suavemente curvados. El pulgar toca de lado, no plano sobre la uña.</p>
      <p>Esto es una posición para tocar, no un consejo médico. Si una postura duele, paras y la cambias.</p>
      <h2>Cinco dedos en Do</h2>
      <p>Una posición de cinco dedos cubre cinco teclas blancas seguidas. En la posición de Do, el pulgar derecho se pone en el Do central y los dedos 2, 3, 4 y 5 en Re, Mi, Fa y Sol. La mano izquierda puede usar los mismos nombres una octava más grave: meñique en Do, pulgar en Sol.</p>
      <p>La lección «Posición de Do» de Sonata usa esta forma. Las notas son Do, Re, Mi, Fa y Sol, y la vuelta.</p>
      <h2>Cuando la mano se mueve</h2>
      <p>Si la pieza sale de esas cinco teclas, la mano tiene que moverse. El pulgar puede pasar por debajo de los otros dedos, o se desplaza la mano entera. La guía de una lección de Sonata muestra el dedo de la nota que vas a tocar. Es una sugerencia para ese paso. No es una digitación para todas las partituras que abras.</p>
      <p><a href="/app.html">Abre Sonata</a> y empieza desde el inicio. Si ya conoces esta posición, la prueba de nivel puede llevarte a la lección de la posición de Do en lugar de los primeros ejercicios de teclas blancas.</p>`
    }
  },
  {
    en: {
      file: 'guides/reading-sheet-music.html',
      url: ORIGIN + '/guides/reading-sheet-music.html',
      title: 'Reading sheet music — Sonata',
      desc: 'The treble staff, where middle C sits, and the quarter, half, whole and eighth notes Sonata introduces.',
      h1: 'Reading sheet music',
      lead: 'Sonata does not start you on a full page of music. The staff arrives after the notes have names.',
      html: `<h2>Five lines</h2>
      <p>The staff is five lines. Notes sit on the lines and in the spaces. A treble clef at the start marks the staff most right-hand melodies use. Middle C (Do) sits on a short extra line just below that staff. From there, the white-key notes go up line, space, line, space.</p>
      <h2>What Sonata shows first</h2>
      <p>The first lessons write the note as a name, Do or C, and light the key. You do not have to read the staff to finish them. A later lesson, “Read the staff”, puts C, E and G on the staff so you can match the name to the place.</p>
      <h2>Note values in the app</h2>
      <p>The lesson “Rhythm figures” uses four lengths, counted in the beats of that lesson:</p>
      <ul>
        <li>A quarter note lasts one beat.</li>
        <li>A half note lasts two beats.</li>
        <li>A whole note lasts four beats.</li>
        <li>An eighth note lasts half a beat.</li>
      </ul>
      <p>That lesson also includes a quarter rest: one beat of silence. A dot after a note, a sharp or flat on the staff, and the bass clef are not part of this page. Sonata still writes the note you should play in words, so you can check the staff against the name.</p>`
    },
    es: {
      file: 'es/guias/leer-partituras.html',
      url: ORIGIN + '/es/guias/leer-partituras.html',
      title: 'Leer partituras — Sonata',
      desc: 'El pentagrama en clave de sol, dónde está el Do central y la negra, la blanca, la redonda y la corchea que presenta Sonata.',
      h1: 'Leer partituras',
      lead: 'Sonata no empieza con una página llena de música. El pentagrama llega cuando las notas ya tienen nombre.',
      html: `<h2>Cinco líneas</h2>
      <p>El pentagrama son cinco líneas. Las notas se colocan en las líneas y en los espacios. Una clave de sol al principio marca el pentagrama de la mayoría de las melodías de la mano derecha. El Do central está en una línea corta justo debajo de ese pentagrama. Desde ahí, las teclas blancas suben línea, espacio, línea, espacio.</p>
      <h2>Lo que Sonata muestra primero</h2>
      <p>Las primeras lecciones escriben la nota con su nombre, Do o C, y encienden la tecla. No hace falta leer el pentagrama para terminarlas. Una lección posterior, «Leer en el pentagrama», pone Do, Mi y Sol en el pentagrama para que puedas unir el nombre con el lugar.</p>
      <h2>Figuras que usa la app</h2>
      <p>La lección «Figuras de ritmo» usa cuatro duraciones, contadas en los pulsos de esa lección:</p>
      <ul>
        <li>La negra dura un pulso.</li>
        <li>La blanca dura dos pulsos.</li>
        <li>La redonda dura cuatro pulsos.</li>
        <li>La corchea dura medio pulso.</li>
      </ul>
      <p>Esa lección también incluye un silencio de negra: un pulso sin tocar. El puntillo, el sostenido o el bemol escritos en el pentagrama, y la clave de fa, no entran en esta página. Sonata sigue escribiendo con palabras la nota que debes tocar, para que puedas comprobar el pentagrama con el nombre.</p>`
    }
  },
  {
    en: {
      file: 'guides/first-steps.html',
      url: ORIGIN + '/guides/first-steps.html',
      title: 'First steps in Sonata — Sonata',
      desc: 'Open Sonata in the browser, play with the screen, letters, microphone or MIDI, and see where the placement test can start you.',
      h1: 'First steps',
      lead: 'You can play a note in the browser without an account. This is what the app actually does on the first visit.',
      html: `<h2>Open it</h2>
      <p><a href="/app.html">Open the app</a>. Progress stays in this browser. There is no account to create. The microphone, if you turn it on, is processed on the device. The sound is not uploaded.</p>
      <h2>Four ways to play a note</h2>
      <ul>
        <li>Tap the keys on the screen.</li>
        <li>Use the letter keys C D E F G A B. If the note is in a higher octave, that letter follows it. Shift with a letter, or the 8 key, reaches the higher C.</li>
        <li>Allow the microphone and play an acoustic or digital piano. The lesson shows the note it heard. If it hears nothing, it says so and lists what to try.</li>
        <li>Connect MIDI where the browser allows it. After the first connection, Sonata asks for that piano again the next time you open it.</li>
      </ul>
      <h2>Where you start</h2>
      <p>The first course begins on the white keys: C, D and E. If you already play, the placement test on the home screen can move your starting lesson. A confident result opens C position. A reading result opens the staff lesson. A rhythm result opens rhythm figures. The earlier lessons stay on the path. They are not marked finished, and they do not award XP or chests.</p>
      <h2>While you practise</h2>
      <p>Inside a lesson you can loop a section, slow the tempo, practise one hand, or wait until the note is right. On a short landscape screen those controls stay in a row above the keyboard. A wrong note says why it counted. A late note says how many milliseconds after the beat it arrived. An unclear microphone reading does not lower the score.</p>
      <p>Coins in the app come from practice and chests. They buy looks in the shop. They are not money, and they do not unlock lessons.</p>`
    },
    es: {
      file: 'es/guias/primeros-pasos.html',
      url: ORIGIN + '/es/guias/primeros-pasos.html',
      title: 'Primeros pasos en Sonata — Sonata',
      desc: 'Abre Sonata en el navegador, toca con la pantalla, las letras, el micrófono o MIDI, y mira dónde puede situarte la prueba de nivel.',
      h1: 'Primeros pasos',
      lead: 'Puedes tocar una nota en el navegador sin crear una cuenta. Esto es lo que la app hace de verdad en la primera visita.',
      html: `<h2>Ábrela</h2>
      <p><a href="/app.html">Abre la app</a>. El progreso se queda en este navegador. No hay una cuenta que crear. El micrófono, si lo activas, se procesa en el dispositivo. El sonido no se sube.</p>
      <h2>Cuatro formas de tocar una nota</h2>
      <ul>
        <li>Pulsa las teclas de la pantalla.</li>
        <li>Usa las letras C D E F G A B. Si la nota está en una octava más aguda, esa letra la sigue. Mayús con una letra, o la tecla 8, llega al Do agudo.</li>
        <li>Permite el micrófono y toca un piano acústico o digital. La lección muestra la nota que oyó. Si no oye nada, lo dice y enumera qué probar.</li>
        <li>Conecta MIDI donde el navegador lo permita. Después de la primera conexión, Sonata vuelve a pedir ese piano la próxima vez que la abras.</li>
      </ul>
      <h2>Dónde empiezas</h2>
      <p>El primer curso empieza en las teclas blancas: Do, Re y Mi. Si ya tocas, la prueba de nivel de la pantalla de inicio puede mover la lección de partida. Un resultado de «Seguro» abre la posición de Do. Un resultado de lectura abre la lección del pentagrama. Un resultado de ritmo abre las figuras de ritmo. Las lecciones anteriores siguen en el camino. No se marcan como hechas y no dan XP ni cofres.</p>
      <h2>Mientras practicas</h2>
      <p>Dentro de una lección puedes repetir un fragmento, bajar el tempo, practicar una mano o esperar hasta que la nota sea la correcta. En una pantalla apaisada corta, esos controles se quedan en una fila sobre el teclado. Una nota mal tocada dice por qué contó. Una nota tarde dice cuántos milisegundos después del pulso llegó. Una lectura poco clara del micrófono no baja la puntuación.</p>
      <p>Las monedas de la app salen de la práctica y de los cofres. Compran aspectos en la tienda. No son dinero y no desbloquean lecciones.</p>`
    }
  }
];

function shell(page, lang, other) {
  const home = lang === 'es' ? '/?lang=es' : '/';
  const guidesHome = lang === 'es' ? '/es/guias/' : '/guides/';
  const label = lang === 'es' ? 'Guías' : 'Guides';
  const otherLabel = lang === 'es' ? 'English' : 'Español';
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.desc}">
<link rel="canonical" href="${page.url}">
<link rel="alternate" hreflang="en" href="${lang === 'en' ? page.url : other.url}">
<link rel="alternate" hreflang="es" href="${lang === 'es' ? page.url : other.url}">
<link rel="alternate" hreflang="x-default" href="${lang === 'en' ? page.url : other.url}">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.desc}">
<meta property="og:url" content="${page.url}">
<meta property="og:type" content="article">
<meta property="og:image" content="${ORIGIN}/og.png">
<meta name="theme-color" content="#218fe0">
<link rel="icon" href="/icons/favicon.png?v=70">
<link rel="stylesheet" href="/guides/guides.css">
</head>
<body>
<a class="skip" href="#contenido">${lang === 'es' ? 'Saltar al contenido' : 'Skip to content'}</a>
<header class="g-header">
  <a class="logo" href="${home}"><img class="logo-mark" src="/icons/icon-192.png?v=70" alt="Sonata" width="34" height="34"> sonata</a>
  <nav aria-label="${label}">
    <a href="${guidesHome}"${page.file.endsWith('index.html') ? ' aria-current="page"' : ''}>${label}</a>
    <a href="/app.html">${lang === 'es' ? 'Abrir la app' : 'Open the app'}</a>
  </nav>
  <p class="lang-pair"><a href="${other.url}" hreflang="${lang === 'es' ? 'en' : 'es'}">${otherLabel}</a></p>
</header>
<main id="contenido" class="wrap">
  <h1>${page.h1}</h1>
  <p class="lead">${page.lead}</p>
  ${page.html}
</main>
<footer class="g-footer wrap">
  <p>© 2026 Sonata</p>
  <p>
    <a href="${home}">${lang === 'es' ? 'Inicio' : 'Home'}</a>
    <a href="/privacy.html">${lang === 'es' ? 'Privacidad' : 'Privacy'}</a>
    <a href="/terms.html">${lang === 'es' ? 'Términos' : 'Terms'}</a>
  </p>
</footer>
</body>
</html>
`;
}

for (const pair of pages) {
  for (const lang of ['en', 'es']) {
    const page = pair[lang];
    const other = pair[lang === 'en' ? 'es' : 'en'];
    const dest = join(root, page.file);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, shell(page, lang, other));
  }
}

console.log('guides written', pages.length * 2);
