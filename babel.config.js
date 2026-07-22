module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    // inline-import bundles the .sql migration files Drizzle Kit generates
    // directly into the JS bundle, since Metro can't load raw .sql at runtime.
    // react-native-worklets/plugin must be listed last (Reanimated v4 requirement).
    plugins: [['inline-import', { extensions: ['.sql'] }], 'react-native-worklets/plugin'],
  };
};
