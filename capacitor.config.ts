import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ringsidegm.app',
  appName: 'RingVora GM',
  webDir: 'dist',
  backgroundColor: '#0B0E14',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0B0E14',
  },
  ios: {
    contentInset: 'never',
    backgroundColor: '#0B0E14',
    preferredContentMode: 'mobile',
    allowsLinkPreview: false,
    scrollEnabled: true,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0B0E14',
    },
  },
};

export default config;
