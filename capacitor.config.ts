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
