import type { CapacitorConfig } from '@capacitor/cli';

// Capacitor settings used when the web app is wrapped as an Android app.
// webDir is the folder "ionic build" / "ng build" writes the finished website to.
const config: CapacitorConfig = {
  appId: 'edu.uci.in4matx133.rouletteruse',
  appName: 'Roulette Ruse',
  webDir: 'www',
};

export default config;
