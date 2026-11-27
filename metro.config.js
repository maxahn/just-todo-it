const { getDefaultConfig } = require("@expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

config.transformer = {
  ...config.transformer,
  assetPlugins: [
    "expo-asset/tools/hashAssetFiles",
    ...(config.transformer?.assetPlugins ?? []),
  ],
};

module.exports = withNativeWind(config, { input: "./global.css" });
