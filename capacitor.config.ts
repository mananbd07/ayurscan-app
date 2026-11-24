import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.ayurscan.app',
  appName: 'AyurScan',
  webDir: 'dist/client',
  server: {
    androidScheme: 'https'
  }
};

export default config;
