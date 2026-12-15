import type { CapacitorConfig } from '@capacitor/cli';

// Sonata · app nativa (Android ahora, iOS después). Los archivos web se empaquetan en local desde www/
// (scripts/build-web.mjs); la app no carga pianosonata.app en un WebView remoto.
const config: CapacitorConfig = {
  appId: 'app.pianosonata.sonata',
  appName: 'Sonata',
  webDir: 'www',
  android: {
    allowMixedContent: false,
    captureInput: false,
    webContentsDebuggingEnabled: false
  },
  plugins: {
    // Edge-to-edge (Android 15+): the WebView gets the system bar / cutout insets and Capacitor also writes them
    // to --safe-area-inset-* (styles.css uses the larger of these and env(safe-area-inset-*)), so no content or
    // tap target sits under the status bar, the notch or the 3-button navigation bar.
    SystemBars: {
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover'
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#ffffff',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false
    },
    SocialLogin: {
      providers: {
        google: true,
        facebook: false,
        apple: false,
        twitter: false
      },
      logLevel: 1
    }
  }
};

export default config;
