import type { CapacitorConfig } from '@capacitor/cli';

// The Android app opens your PodLink server. Set its address when syncing:
//   APP_URL=https://pods.example.com npm run mobile:sync
const url = process.env.APP_URL;

const config: CapacitorConfig = {
  appId: 'com.podlink.app',
  appName: 'podlink',
  webDir: 'out',
  server: { androidScheme: 'https', ...(url && { url }) },
};

export default config;
