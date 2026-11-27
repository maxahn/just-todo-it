const fs = require("fs");
const path = require("path");

const VERSION_FILE = path.join(__dirname, "..", "version.json");

const args = process.argv.slice(2);
const bumpIos = args.includes("--ios") || (!args.includes("--android") && !args.includes("--version"));
const bumpAndroid = args.includes("--android") || (!args.includes("--ios") && !args.includes("--version"));
const versionIndex = args.indexOf("--version");
const newVersion = versionIndex !== -1 ? args[versionIndex + 1] : null;

const config = JSON.parse(fs.readFileSync(VERSION_FILE, "utf-8"));

if (newVersion) {
  if (!/^\d+\.\d+\.\d+$/.test(newVersion)) {
    console.error(`Invalid version format: ${newVersion} (expected x.y.z)`);
    process.exit(1);
  }
  config.version = newVersion;
  console.log(`Version → ${newVersion}`);
}

if (bumpIos) {
  const prev = config.ios.buildNumber;
  config.ios.buildNumber = String(parseInt(prev, 10) + 1);
  console.log(`iOS buildNumber: ${prev} → ${config.ios.buildNumber}`);
}

if (bumpAndroid) {
  const prev = config.android.versionCode;
  config.android.versionCode = prev + 1;
  console.log(`Android versionCode: ${prev} → ${config.android.versionCode}`);
}

fs.writeFileSync(VERSION_FILE, JSON.stringify(config, null, 2) + "\n");
