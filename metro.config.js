const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Drizzle Kit emits .sql migration files that need to be importable as
// bundled source (see babel.config.js's inline-import plugin).
config.resolver.sourceExts.push('sql');

// Expo SQLite web support requires bundling wa-sqlite.wasm as an asset
config.resolver.assetExts.push('wasm');

module.exports = withNativeWind(config, { input: './global.css' });
