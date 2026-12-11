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
