# Play Store & App Store Release Checklist

## Google Play Store (Active Android Build)
- **Adaptive Icon**: Configured in `res/drawable/ic_launcher_foreground.xml` (72dp safe zone) & `ic_launcher_background.xml` (`#5C11ED`), plus density PNG fallbacks in `mipmap-*`.
- **Permissions**: Least-privilege (`VIBRATE` only). Media selection uses the zero-permission Android Photo Picker (`PickVisualMedia`).
- **Privacy & Child Safety**:
  - Neutral age selection with no default and no age-upsell nudging.
  - Under-13 / unknown age blocks Friends, sharing, leagues, photo upload (unless parent-approved), and rewarded ads.
  - Parent Gate (`Adult check`) protects Parent Area & child settings.
- **In-App Account & Data Deletion**: Available in `Me -> Delete Account & All Local Data` (wipes Room + DataStore).
- **Play Billing**: Replace mock toggles in `KnowIqPaywallDialog` with Google Play Billing Library (`BillingClient`) before production release.

## Play Console Upload Key & Release 7 (1.0.6) Guide
- **Upload Key Status (`SHA1: AD:4E:A2:62:FD:49:EB:89:62:7D:6F:8D:82:88:44:70:C1:D8:7D:42`)**:
  - This repository does **not** contain any `.jks` / `.keystore` file, password, or git history referencing release 6 (`1.0.5`).
  - Legacy `app/build.gradle.kts` (`com.aistudio.knowiq.mrrizu`) is at `versionCode = 1`, `versionName = "1.0"`, and expects an external keystore via `KEYSTORE_PATH` / `my-upload-key.jks` (`keyAlias = "upload"`).
  - The active Capacitor app in `src/` uses `capacitor.config.json` (`com.knowiq.app`). **Confirm your Play Console package name before building release 7**, and override with `ANDROID_APP_ID=...` if your listing uses `com.aistudio.knowiq.mrrizu`.
- **If you still have the original `.jks` locally or in another CI repo:**
  ```bash
  bash scripts/verify-upload-key.sh /path/to/your.jks upload
  ```
- **If you lost the original `.jks` (reset upload key safely via Play App Signing):**
  1. Generate a fresh key + PEM certificate:
     ```bash
     npm run android:verify-key -- --generate ./keystore-out
     ```
  2. Open **Google Play Console -> KnowIQ -> App integrity -> App signing -> Request upload key reset**.
  3. Select **"I lost my upload key"**, upload `./keystore-out/upload_certificate.pem`, and submit (usually approved within 48 hours).
- **Build signed Play Console `.aab` (Release 7 / `1.0.6`):**
  - Local:
    ```bash
    ANDROID_KEYSTORE_PATH=/path/to/upload.jks \
    ANDROID_KEYSTORE_PASSWORD=your-store-pass \
    ANDROID_KEY_ALIAS=upload \
    ANDROID_KEY_PASSWORD=your-key-pass \
    npm run build:aab
    ```
    *(Add `EXPECTED_UPLOAD_SHA1=SKIP` after an upload key reset, and `ANDROID_APP_ID=<your-play-package-id>` if different from `com.knowiq.app`.)*
  - GitHub Actions: Store `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` in **Repo Settings -> Secrets -> Actions**, then run **Actions -> Build Signed KnowIQ Release AAB (Google Play)**.

## Apple App Store (Cross-Platform Handoff Notes)
- **Shared Core**: Port pure Kotlin files under `com.example.engine` directly via Kotlin Multiplatform (KMP) or mirror into Swift (`SeededRng`, `EloEngine`, `Generators`, `RevisionScheduler`, `SessionPlanner`, `AuthorityService`).
- **StoreKit 2 & RevenueCat**: Connect `KnowIqPaywallDialog` and `Restore Purchase` to StoreKit 2.
- **App Icon**: Export `knowiq_icon_square.png` at 1024×1024 RGB (no alpha transparency) for Xcode Asset Catalog.
- **Widgets**: Implement native `WidgetKit` (SwiftUI) and `GlanceAppWidget` (Kotlin) matching the small streak and medium week-ring previews in `Me -> Home-Screen Widget Previews`.
- **Account Deletion**: Required by App Store Review Guideline 5.1.1(v) — already implemented in-app.
