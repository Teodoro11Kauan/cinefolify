const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Monorepo (pnpm, node-linker=hoisted): o Expo 51 não detecta o pnpm-workspace.yaml
// sozinho. Observa a raiz inteira e procura dependências nos dois node_modules.
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Os pacotes @cinefolify/* expõem subcaminhos (core/hooks, api/tmdb-client) e
// escolhem a entrada nativa do ui pela condição "react-native" do campo exports.
config.resolver.unstable_enablePackageExports = true;
config.resolver.unstable_conditionNames = ['react-native', 'require', 'default'];

module.exports = withNativeWind(config, {
  input: './src/global.css',
  // O preset usa rem pensando em 16px (padrão web); o NativeWind assume 14px.
  inlineRem: 16,
});
