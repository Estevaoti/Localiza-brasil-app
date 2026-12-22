module.exports = ({ config }) => ({
  ...config,
  version: '2.0.0',
  icon: './assets/localiza-icon.png',
  android: {
    ...config.android,
    versionCode: Math.max(Number(config.android?.versionCode || 1) + 1, 2),
    permissions: [...new Set([...(config.android?.permissions || []),
      'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'])],
    adaptiveIcon: {
      foregroundImage: './assets/localiza-adaptive.png',
      backgroundColor: '#111820'
    }
  },
  plugins: [
    ...(config.plugins || []).filter(p => !['expo-location', 'expo-secure-store'].includes(Array.isArray(p) ? p[0] : p)),
    ['expo-location', {
      locationWhenInUsePermission: 'Permitir que o Localiza Brasil consulte sua localização.',
      isAndroidBackgroundLocationEnabled: false,
      isIosBackgroundLocationEnabled: false
    }],
    'expo-secure-store'
  ]
});
