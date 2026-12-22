#!/usr/bin/env bash
set -euo pipefail

# Builds the LATEST KnowIQ React/Vite app (/src) into a fresh Android APK via Capacitor.
# IMPORTANT: Do NOT run ./gradlew at the repo root — that builds the old /app Kotlin project!

ADMOB_APP_ID="${ADMOB_APP_ID:-ca-app-pub-3940256099942544~3347511713}"

echo "==> 1/5 Installing web dependencies..."
npm install --no-audit --no-fund

echo "==> 2/5 Building latest web bundle (service worker disabled for APK)..."
rm -rf dist
VITE_BUILD_TARGET=capacitor npm run build

echo "==> 3/5 Installing Capacitor 6 Android + AdMob + Share bridge..."
npm install --no-save @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6 @capacitor-community/admob@6 @capacitor/share@6

echo "==> 4/5 Syncing latest dist/ into fresh android/ Capacitor project..."
rm -rf android
npx cap add android
npx cap sync android

MANIFEST="android/app/src/main/AndroidManifest.xml"
if [ -f "$MANIFEST" ] && ! grep -q "com.google.android.gms.ads.APPLICATION_ID" "$MANIFEST"; then
  sed -i.bak "s|</application>|    <meta-data android:name=\"com.google.android.gms.ads.APPLICATION_ID\" android:value=\"${ADMOB_APP_ID}\" />\n    </application>|" "$MANIFEST"
  rm -f "${MANIFEST}.bak"
fi

echo "==> 5/5 Compiling APK inside android/..."
cd android
chmod +x gradlew
./gradlew clean assembleDebug
cd ..

cp android/app/build/outputs/apk/debug/app-debug.apk KnowIQ-latest-debug.apk
echo ""
echo "SUCCESS! Latest APK built at: $(pwd)/KnowIQ-latest-debug.apk"
echo "Uninstall any older KnowIQ APK on your phone before installing this one."
