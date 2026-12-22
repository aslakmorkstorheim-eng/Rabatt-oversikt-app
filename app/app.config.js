const { withAndroidManifest } = require('expo/config-plugins');

// Emulatorprøven henter oppdateringen fra maskinen den kjører på, og der er det bare http.
const tillatHttp = (config) =>
  withAndroidManifest(config, (c) => {
    c.modResults.manifest.application[0].$['android:usesCleartextTraffic'] = 'true';
    return c;
  });

module.exports = ({ config }) => {
  const url = process.env.OPPDATERING_URL;
  if (!url) return config;
  return { ...config, updates: { ...config.updates, url }, plugins: [...config.plugins, tillatHttp] };
};
