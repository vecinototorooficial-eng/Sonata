# Sonata · app Android (Capacitor 9)

App nativa con los archivos de Sonata empaquetados en local (no carga la web en remoto).

## Requisitos
- Node 24+, JDK 21, Android SDK (compileSdk 37). En la box: `source /home/box/android-sdk/setup-env.sh`.

## Compilar
```bash
npm install
node scripts/build-web.mjs        # copia los archivos de la app a www/ (ignorado por git)
npx cap sync android
cd android && ./gradlew assembleDebug bundleRelease
```
- APK de prueba: `android/app/build/outputs/apk/debug/app-debug.apk`
- AAB firmado (Google Play): `android/app/build/outputs/bundle/release/app-release.aab`

## Firma
`android/app/build.gradle` lee la clave de subida de `keystore.properties` (`SONATA_KEYSTORE_PROPERTIES`,
`/home/box/sonata-keystore/keystore.properties` o `android/keystore.properties`) o de las variables
`SONATA_UPLOAD_STORE_FILE`, `SONATA_UPLOAD_STORE_PASSWORD`, `SONATA_UPLOAD_KEY_ALIAS`, `SONATA_UPLOAD_KEY_PASSWORD`.
Nunca se suben claves ni contraseñas al repositorio.

## Iconos y splash
`python3 scripts/build-app-assets.py` genera `assets/` desde `icons/`, y luego
`npx @capacitor/assets generate --android --iconBackgroundColor '#1a93f5' --splashBackgroundColor '#ffffff' --splashBackgroundColorDark '#14213b'`.

## Plataforma (`platform.js`)
- Web: todo igual que siempre (Stripe, service worker, aviso de instalación).
- Android: nunca Stripe; la suscripción se gestiona en Google Play (Fase 2: Google Play Billing directo vía `BillingProvider`).
  Inicio de sesión nativo con Google (Credential Manager → Supabase `id_token`), enlace mágico por
  `app.pianosonata.sonata://auth`, botón Atrás, pantalla activa al tocar y enlaces del sitio en el navegador.

## Bordes y orientación (v1.0.2)
- Edge-to-edge: `SystemBars.insetsHandling: 'css'` en `capacitor.config.ts`. `styles.css` usa `--sat/--sar/--sab/--sal`
  (el mayor de `env(safe-area-inset-*)` y `--safe-area-inset-*` de Capacitor) en la cabecera, la barra de pestañas,
  los overlays y la práctica en horizontal, para que nada quede bajo la barra de estado, el notch o los botones de Android.
- Orientación: `@capacitor/screen-orientation`. `platform.js` fija vertical en inicio y menús y libera la rotación en las
  pantallas de práctica (`play`, `rhythm`, `hands`, `improv`, `composer`); el aviso «Gira el móvil» no cambia. En la web no se bloquea nada.
