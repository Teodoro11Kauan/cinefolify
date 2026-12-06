const baseConfig = require('./base.js');

module.exports = {
  ...baseConfig,
  extends: [
    ...baseConfig.extends,
    'plugin:react-native/all',
  ],
  plugins: [...baseConfig.plugins, 'react-native'],
  rules: {
    ...baseConfig.rules,
    'react-native/no-unused-styles': 'warn',
    'react-native/split-platform-components': 'warn',
    'react-native/no-inline-styles': 'warn',
    'react-native/no-color-literals': 'warn',
    'react-native/no-raw-text': 'off',
  },
};