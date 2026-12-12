module.exports = function (api) {
  api.cache(true);
  return {
    // nativewind/babel já inclui o plugin do Reanimated: não repetir aqui
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
  };
};
