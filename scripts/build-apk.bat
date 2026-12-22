@echo off
setlocal enabledelayedexpansion

REM Builds the LATEST KnowIQ React/Vite app (src\) into a fresh Android APK via Capacitor.
REM IMPORTANT: Do NOT run gradlew at the repo root — that builds the old app\ Kotlin project!

if "%ADMOB_APP_ID%"=="" set ADMOB_APP_ID=ca-app-pub-3940256099942544~3347511713

echo ==^> 1/5 Installing web dependencies...
call npm install --no-audit --no-fund || exit /b 1

echo ==^> 2/5 Building latest web bundle (service worker disabled for APK)...
if exist dist rmdir /s /q dist
set VITE_BUILD_TARGET=capacitor
call npm run build || exit /b 1

echo ==^> 3/5 Installing Capacitor 6 Android + AdMob + Share bridge...
call npm install --no-save @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6 @capacitor-community/admob@6 @capacitor/share@6 || exit /b 1

echo ==^> 4/5 Syncing latest dist\ into fresh android\ Capacitor project...
if exist android rmdir /s /q android
call npx cap add android || exit /b 1
call npx cap sync android || exit /b 1

powershell -NoProfile -Command ^
  "$p = 'android\app\src\main\AndroidManifest.xml'; if ((Test-Path $p) -and -not ((Get-Content $p -Raw) -match 'com.google.android.gms.ads.APPLICATION_ID')) { (Get-Content $p -Raw) -replace '</application>', \"    <meta-data android:name=`\"com.google.android.gms.ads.APPLICATION_ID`\" android:value=`\"%ADMOB_APP_ID%`\" />`r`n    </application>\" | Set-Content $p }"

echo ==^> 5/5 Compiling APK inside android\...
cd android
call gradlew.bat clean assembleDebug || exit /b 1
cd ..

copy /y android\app\build\outputs\apk\debug\app-debug.apk KnowIQ-latest-debug.apk >nul
echo.
echo SUCCESS! Latest APK built at: %cd%\KnowIQ-latest-debug.apk
echo Uninstall any older KnowIQ APK on your phone before installing this one.
