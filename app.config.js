/* eslint-disable no-undef */
import "dotenv/config";
import versionConfig from "./version.json";

const CHANNELS = {
  Development: "development",
  DevelopStaging: "develop-staging",
  Staging: "staging",
  Preview: "preview",
  Production: "production",
};

const APP_NAME = "Task Focus";
const BUNDLE_ID = APP_NAME.replace(" ", ".");

let channelConfig = {
  appName: APP_NAME,
  bundleIdentifier: `com.maxapp.${BUNDLE_ID}`,
};

switch (process.env.CHANNEL) {
  case CHANNELS.Development:
    channelConfig = {
      appName: `(Dev) ${APP_NAME}`,
      bundleIdentifier: `com.maxapp.${BUNDLE_ID}.development`,
    };
    break;
  case CHANNELS.DevelopStaging:
    channelConfig = {
      appName: `(DevStaging) ${APP_NAME}`,
      bundleIdentifier: `com.maxapp.${BUNDLE_ID}.developstaging`,
    };
    break;
  case CHANNELS.Staging:
    channelConfig = {
      appName: `(Staging) ${APP_NAME}`,
      bundleIdentifier: `com.maxapp.${BUNDLE_ID}.staging`,
    };
    break;
  case CHANNELS.Preview:
    channelConfig = {
      appName: `(Preview) ${APP_NAME}`,
      bundleIdentifier: `com.maxapp.${BUNDLE_ID}.preview`,
    };
    break;
  case CHANNELS.Production:
    channelConfig = {
      appName: APP_NAME,
      bundleIdentifier: `com.maxapp.${BUNDLE_ID}.tracker`,
    };
    break;
  default:
    break;
}

const AdaptiveIcon = {
  foregroundImage: "./assets/images/adaptive-icon.png",
  backgroundColor: "#0F172A",
};

const config = {
  expo: {
    name: channelConfig.appName,
    slug: "task-focus",
    version: versionConfig.version,
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "myapp",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
      bundleIdentifier: channelConfig.bundleIdentifier,
      buildNumber: versionConfig.ios.buildNumber,
      config: {
        usesNonExemptEncryption: false,
      },
      icon: "./assets/images/icon-with-background.png",
    },
    android: {
      adaptiveIcon: AdaptiveIcon,
      versionCode: versionConfig.android.versionCode,
      random: "",
      package: channelConfig.bundleIdentifier,
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png",
    },
    plugins: [
      "expo-font",
      "expo-sqlite",
      "expo-status-bar",
      "expo-web-browser",
      "expo-router",
      [
        "expo-splash-screen",
        {
          image: "./assets/images/icon.png",
          imageWidth: 256,
          resizeMode: "contain",
          backgroundColor: "#0F172A",
        },
      ],
      [
        "expo-secure-store",
        {
          configureAndroidBackup: true,
          faceIDPermission:
            "Allow $(PRODUCT_NAME) to access your Face ID biometric data.",
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      router: {
        origin: false,
      },
      eas: {
        projectId: "3056a6bf-da3d-47f9-b00c-bee57c1c38ea",
      },
    },
    runtimeVersion: {
      policy: "appVersion",
    },
    updates: {
      url: "https://u.expo.dev/3056a6bf-da3d-47f9-b00c-bee57c1c38ea",
    },
  },
};

export default config;
