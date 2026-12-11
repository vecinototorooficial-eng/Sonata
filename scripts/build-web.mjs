// Copia solo los archivos que la app necesita en tiempo de ejecución (~2 MB) a www/ (ignorado por git)
// para empaquetarlos en local con Capacitor. Sin service worker: la app ya trae sus archivos.
import { cpSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');
const FILES = ['app.html', 'app.js', 'styles.css', 'music.js', 'i18n.js', 'i18n-packs.js', 'i18n-landing.js', 'mic-session.js', 'oauth.js', 'pitch.js', 'config.js', 'platform.js', 'manifest.webmanifest', 'favicon.ico'];
const DIRS = ['icons'];
const CAPACITOR_RUNTIME = join(root, 'node_modules', '@capacitor', 'core', 'dist', 'capacitor.js');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of FILES) {
  const from = join(root, f);
  if (!existsSync(from)) throw new Error(`build-web: falta ${f}`);
  copyFileSync(from, join(out, f));
}
for (const d of DIRS) cpSync(join(root, d), join(out, d), { recursive: true });

// Runtime de Capacitor (sin bundler): define registerPlugin() sobre el puente nativo. Solo existe en www/.
if (!existsSync(CAPACITOR_RUNTIME)) throw new Error('build-web: ejecuta npm install (falta @capacitor/core)');
copyFileSync(CAPACITOR_RUNTIME, join(out, 'capacitor.js'));
const appHtml = join(out, 'app.html');
const html = readFileSync(appHtml, 'utf8');
const hook = '<script defer src="./platform.js"></script>';
if (!html.includes(hook)) throw new Error('build-web: app.html debe cargar platform.js');
writeFileSync(appHtml, html.replace(hook, '<script defer src="./capacitor.js"></script>\n' + hook));

// Entrada de la app: redirige a app.html conservando query y hash.
writeFileSync(join(out, 'index.html'), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Sonata</title>
<meta http-equiv="refresh" content="0; url=./app.html">
<script>location.replace('./app.html' + location.search + location.hash);</script>
</head>
<body></body>
</html>
`);

function size(p) {
  const st = statSync(p);
  if (!st.isDirectory()) return st.size;
  return readdirSync(p).reduce((sum, n) => sum + size(join(p, n)), 0);
}
console.log(`www/ listo: ${(size(out) / 1024 / 1024).toFixed(2)} MB`);
