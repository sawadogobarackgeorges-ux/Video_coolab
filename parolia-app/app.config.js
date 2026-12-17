// Configuration Expo de Parolia.
// Le numéro de version Android suit le numéro de construction GitHub,
// pour que chaque nouvel APK s'installe par-dessus le précédent.
const run = Number(process.env.GITHUB_RUN_NUMBER || 1);

module.exports = {
  expo: {
    name: 'Parolia',
    slug: 'parolia',
    version: '2.0.0',
    orientation: 'default',
    icon: './assets/images/icon.png',
    scheme: 'parolia',
    userInterfaceStyle: 'automatic',
    android: {
      package: 'com.parolia.v2',
      versionCode: run,
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        backgroundColor: '#1f4fd1',
      },
      predictiveBackGestureEnabled: false,
    },
    ios: { bundleIdentifier: 'com.parolia.v2', supportsTablet: true },
    web: { output: 'single', favicon: './assets/images/icon.png' },
    plugins: [
      'expo-router',
      ['expo-splash-screen', { backgroundColor: '#f4f7fc', image: './assets/images/icon.png', imageWidth: 120 }],
      ['expo-notifications', { color: '#1f4fd1' }],
    ],
    experiments: { typedRoutes: true, reactCompiler: true },
  },
};
