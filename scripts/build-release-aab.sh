#!/usr/bin/env bash
set -euo pipefail

# Builds a signed Google Play Console Release Bundle (.aab) + Release APK from the active React/Vite app (/src)
# using Capacitor 6. Never hardcodes secrets — provide keystore credentials via environment variables.
#
# Required env vars:
#   ANDROID_KEYSTORE_PATH      Path to your upload .jks / .keystore file
#   ANDROID_KEYSTORE_PASSWORD  Keystore password
#   ANDROID_KEY_ALIAS          Key alias (e.g. "upload")
#   ANDROID_KEY_PASSWORD       Key password (defaults to ANDROID_KEYSTORE_PASSWORD if unset)
#
# Optional env vars:
#   ANDROID_APP_ID             Override Capacitor appId to match your Play Console listing
#                              (e.g. com.knowiq.app or com.aistudio.knowiq.mrrizu)
#   ANDROID_VERSION_CODE       Default: 7 (next after release 6)
#   ANDROID_VERSION_NAME       Default: 1.0.6 (next after 1.0.5)
#   EXPECTED_UPLOAD_SHA1       Set to expected SHA-1 to fail fast on wrong keystore.
#                              Pass "SKIP" if building after an upload key reset with a new SHA-1.
#   ADMOB_APP_ID               Your live AdMob App ID (defaults to safe Google test App ID)

VERSION_CODE="${ANDROID_VERSION_CODE:-7}"
VERSION_NAME="${ANDROID_VERSION_NAME:-1.0.6}"
APP_ID="${ANDROID_APP_ID:-}"
EXPECTED_SHA1="${EXPECTED_UPLOAD_SHA1:-AD:4E:A2:62:FD:49:EB:89:62:7D:6F:8D:82:88:44:70:C1:D8:7D:42}"
ADMOB_APP_ID="${ADMOB_APP_ID:-ca-app-pub-3940256099942544~3347511713}"

: "${ANDROID_KEYSTORE_PATH:?Missing ANDROID_KEYSTORE_PATH env var}"
: "${ANDROID_KEYSTORE_PASSWORD:?Missing ANDROID_KEYSTORE_PASSWORD env var}"
: "${ANDROID_KEY_ALIAS:?Missing ANDROID_KEY_ALIAS env var}"
KEY_PASSWORD="${ANDROID_KEY_PASSWORD:-$ANDROID_KEYSTORE_PASSWORD}"

if [ ! -f "$ANDROID_KEYSTORE_PATH" ]; then
  echo "ERROR: Keystore not found at: $ANDROID_KEYSTORE_PATH" >&2
  exit 1
fi

ABS_KEYSTORE="$(cd "$(dirname "$ANDROID_KEYSTORE_PATH")" && pwd)/$(basename "$ANDROID_KEYSTORE_PATH")"

if [ "$EXPECTED_SHA1" != "SKIP" ] && [ -n "$EXPECTED_SHA1" ]; then
  echo "==> Verifying keystore SHA-1 against Play Console expected fingerprint..."
  EXPECTED_UPLOAD_SHA1="$EXPECTED_SHA1" \
  ANDROID_KEYSTORE_PASSWORD="$ANDROID_KEYSTORE_PASSWORD" \
    bash scripts/verify-upload-key.sh "$ABS_KEYSTORE" "$ANDROID_KEY_ALIAS"
fi

echo "==> 1/6 Installing web dependencies..."
npm install --no-audit --no-fund

echo "==> 2/6 Building latest KnowIQ web bundle (v${VERSION_NAME}, build ${VERSION_CODE}, SW disabled)..."
rm -rf dist
VITE_BUILD_TARGET=capacitor npm run build

echo "==> 3/6 Installing Capacitor 6 Android + AdMob + Share bridge..."
npm install --no-save @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6 @capacitor-community/admob@6 @capacitor/share@6

echo "==> 4/6 Generating fresh android/ Capacitor project..."
rm -rf android
npx cap add android
npx cap sync android

GRADLE_FILE="android/app/build.gradle"
if [ ! -f "$GRADLE_FILE" ]; then
  echo "ERROR: Expected ${GRADLE_FILE} not found after cap add android." >&2
  exit 1
fi

echo "==> 5/6 Applying Play Console versionCode=${VERSION_CODE}, versionName=${VERSION_NAME}, and release signing config..."
node -e '
const fs = require("fs");
const gradlePath = process.argv[1];
const versionCode = process.argv[2];
const versionName = process.argv[3];
const appId = process.argv[4];

let g = fs.readFileSync(gradlePath, "utf8");
g = g.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
g = g.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);
if (appId) {
  g = g.replace(/applicationId\s+"[^"]+"/, `applicationId "${appId}"`);
}

const signingBlock = `
    signingConfigs {
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD") ?: System.getenv("ANDROID_KEYSTORE_PASSWORD")
        }
    }
`;

if (!g.includes("signingConfigs {")) {
  g = g.replace(/buildTypes\s*\{/, `${signingBlock}\n    buildTypes {`);
}
g = g.replace(/release\s*\{/, `release {\n            signingConfig signingConfigs.release`);
fs.writeFileSync(gradlePath, g, "utf8");
' "$GRADLE_FILE" "$VERSION_CODE" "$VERSION_NAME" "$APP_ID"

MANIFEST="android/app/src/main/AndroidManifest.xml"
if [ -f "$MANIFEST" ] && ! grep -q "com.google.android.gms.ads.APPLICATION_ID" "$MANIFEST"; then
  sed -i.bak "s|</application>|    <meta-data android:name=\"com.google.android.gms.ads.APPLICATION_ID\" android:value=\"${ADMOB_APP_ID}\" />\n    </application>|" "$MANIFEST"
  rm -f "${MANIFEST}.bak"
fi

echo "==> 6/6 Building signed Play Console AAB + Release APK..."
(
  cd android
  chmod +x gradlew
  ANDROID_KEYSTORE_PATH="$ABS_KEYSTORE" \
  ANDROID_KEYSTORE_PASSWORD="$ANDROID_KEYSTORE_PASSWORD" \
  ANDROID_KEY_ALIAS="$ANDROID_KEY_ALIAS" \
  ANDROID_KEY_PASSWORD="$KEY_PASSWORD" \
    ./gradlew clean bundleRelease assembleRelease
)

OUT_AAB="KnowIQ-${VERSION_NAME}-b${VERSION_CODE}-release.aab"
OUT_APK="KnowIQ-${VERSION_NAME}-b${VERSION_CODE}-release.apk"
cp android/app/build/outputs/bundle/release/app-release.aab "$OUT_AAB"
cp android/app/build/outputs/apk/release/app-release.apk "$OUT_APK"

echo ""
echo "SUCCESS!"
echo "  Signed Play Console AAB: $(pwd)/${OUT_AAB}"
echo "  Signed Release APK:      $(pwd)/${OUT_APK}"
echo "  Version:                 ${VERSION_NAME} (versionCode ${VERSION_CODE})"
