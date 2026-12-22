# KnowIQ — Daily Cognitive-Skills Training App

> *Small challenges. Visible progress.*

KnowIQ is a fast, offline-ready, multi-language cognitive-skills training application built for web, installable PWA, and Android/iOS (Capacitor). It turns 1–3 minute daily puzzle sessions into a calm, rewarding 12-world journey designed to be immediately understandable for learners of every age and literacy level.

---

## Table of Contents

- [Key Features](#key-features)
- [12-World Progression & Showcase Mode](#12-world-progression--showcase-mode)
- [Accessibility & Global Reach](#accessibility--global-reach)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Local Development & Commands](#local-development--commands)
- [Environment Variables](#environment-variables)
- [Firebase Sync & Live Social Competition](#firebase-sync--live-social-competition)
- [Monetization & Ad Revenue Guide](#monetization--ad-revenue-guide)
- [Child Safety & Privacy](#child-safety--privacy)
- [Building the Latest Android APK](#building-the-latest-android-apk)
- [PWA & Android Release Checklist](#pwa--android-release-checklist)

---

## Building the Latest Android APK

> **Why did an older APK show old code?** This repository contains two separate projects:
> - **`app/` (root `gradlew` / `settings.gradle.kts`):** Legacy Kotlin/Jetpack Compose project — **do NOT build this folder**. Opening the repo root directly in Android Studio or running `./gradlew assembleDebug` at the root compiles the old code.
> - **`src/` (React/Vite + Capacitor):** The **real, latest KnowIQ app** shown in preview.

Build the **latest** APK from the extracted ZIP using either option below (requires Node.js 20+, Java 17, and Android SDK):

- **Mac / Linux (1 command):**
  ```bash
  npm run build:apk
  ```
- **Windows (1 command):**
  ```bat
  scripts\build-apk.bat
  ```
- **GitHub Actions (zero local setup):** Push to `main` (or open **Actions → Build KnowIQ Android APK → Run workflow**) and download **`KnowIQ-latest-debug.apk`**.

Always **uninstall any previous KnowIQ APK** from your phone before installing the new one so old WebView data/cache is cleared. Capacitor APK builds automatically disable the PWA service worker (`VITE_BUILD_TARGET=capacitor`) so stale cached code never returns.

---

## Key Features

- **Direct One-Tap Start:** Returning and new learners immediately see a prominent **Start** button at the top of Home that jumps directly to their exact active task—even when browsing another world or unit.
- **12 Themed Worlds & Sculpted Visual Tags:** Each world has its own color atmosphere, themed path backdrop, metallic world medallion, and tactile sculpted unit shield tags showing active, completed, or locked status at a glance.
- **Adaptive Cognitive Engine:** Deterministic seeded question generators with Elo-calibrated difficulty across 12 cognitive domains (patterns, logic, memory, attention, spatial reasoning, math, language, speed, rule switching, and more).
- **Daily Rituals:**
  - **Today's 3-Min Workout** tailored to the player's weakest area
  - **Daily Mind-Opener** (one crisp everyday aha twist)
  - **KnowIQ Daily Puzzle** (5 shared puzzles worldwide with shareable result grid)
  - **Daily Quests & Mystery Chest** (Sparks + 2× XP boosts)
- **12-Domain Assessment Mode:** Timed, hint-free baseline test accessible from the bottom of the Home right rail.
- **Spaced-Repetition Mistakes Review:** Tracks tricky items and schedules gentle tune-up reviews.
- **Spatial Explorer Lab:** Interactive 3D geometry/spatial reasoning practice powered by Three.js.
- **Avatars & Companion:** **Quo** companion mascot with equippable accessories plus **60 studio portrait avatars** (20 Men, 20 Women, 20 Originals).
- **Streaks & Motivation:** Custom animated flame icon, weekly streak calendar, Streak Freezes, Sparks vault, and progressive rank tiers.
- **Mobile-First Safe Areas:** Full top/bottom notch, status-bar, and gesture-bar spacing across iOS, Android, PWA, and desktop (`--kq-safe-top` / `--kq-safe-bottom` + `overlaysWebView: false`).

---

## 12-World Progression & Showcase Mode

- **Strict Sequential Task Unlocking:** Players start at **World 1 → Unit 1 → Task 1** and progress forward sequentially. Future tasks cannot be played out of order.
- **Showcase Preview Transitions for All Worlds & Units:** Learners can tap *any* world or unit to preview its theme and stage layout with full signature transitions:
  - **World-to-World:** Full-screen **Cloud Wipe** transition revealing the incoming chapter.
  - **Unit-to-Unit:** Randomly rotated non-repeating **avatar adventure transitions** (4 distinct styles).
  - Locked worlds and units open strictly in **Showcase Preview Mode** (`Tasks Locked`) so real progress stays protected.
- **Always Resume Straight Home:** Clicking the **Start** button from anywhere—including inside a showcased locked world—redirects immediately to the player's real active unlocked task.

---

## Accessibility & Global Reach

- **15 Supported Languages:** `en`, `zh`, `hi`, `es`, `ar`, `fr`, `bn`, `pt`, `id`, `ur`, `mr`, `te`, `ta`, `gu`, `kn`.
- **Offline Voice Read-Aloud:** Built-in Web Speech API helper (`src/utils/speech.ts`) with **Listen** buttons (`SpeakButton`) on the active world card, prompts, and MCQ options, plus an auto-read toggle in **Me**.
- **Visual Text Comfort Scale:** One-tap **Small / Normal / Large** (`A/A/A`) sizing control in **Me**.
- **Universal Low-Literacy Visual Cues:** Clear symbol legend (`Play · Done · Locked · Stars`), explicit ✓/✕ feedback markers, plain everyday task labels, and zero intimidating question-count clutter.
- **Motion & Contrast:** Light, Dark, and High-Contrast themes plus full `prefers-reduced-motion` and in-app reduced-motion guards.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend UI | React 19, TypeScript, Tailwind CSS v4, Lucide Icons |
| Bundler & PWA | Vite 8, `vite-plugin-pwa` |
| 3D Spatial Lab | Three.js |
| Testing | Vitest 5 (`src/engine/engine.test.ts`, `src/engine/qa.test.ts`) |
| Cloud & Auth | Firebase Auth (Google Sign-In) + Cloud Firestore |
| Mobile Packaging | Capacitor (`capacitor.config.json`) + Android Gradle wrapper |
| Monetization | Google AdMob (native Capacitor bridge), AdSense / H5 Games Ads (web), safe test-preview modal fallback |

---

## Project Structure

```text
├── index.html                  # HTML entry point, viewport-fit=cover, splash loader
├── capacitor.config.json       # Native StatusBar (overlaysWebView: false) & app config
├── .env.example                # Public AdMob/AdSense & frequency-cap env placeholders
├── firestore.rules             # Firestore security rules
├── firebase-blueprint.json     # Firestore data schema blueprint
├── public/                     # Static icons, manifest assets, world backdrop images
└── src/
    ├── App.tsx                 # Shell, routing, transitions, cloud sync, ad orchestration
    ├── index.css               # Tailwind v4, theme tokens, safe-area & motion utilities
    ├── ads/
    │   ├── adConfig.ts         # Google test IDs, live env overrides, bounded cap tuning
    │   └── adManager.ts        # COPPA gate, daily ledger, AdMob/H5/AdSense bridges
    ├── cloud/
    │   └── knowiqCloud.ts      # Firestore progress sync, weekly leagues, live duel rooms
    ├── components/
    │   ├── AdOverlayModal.tsx  # 5s Rewarded & 3s Interstitial preview/web overlay
    │   ├── NativeFeedAdCard.tsx# Non-intrusive native in-feed ad card (AdSense/preview)
    │   ├── DailyQuestChestModal.tsx # Daily chest + optional 5s bonus Sparks ad
    │   ├── RealWorld3DBadge.tsx# Sculpted World3DMedallion, Unit3DBadge, Unit3DTag, shields
    │   ├── SpeakButton.tsx     # Tap-to-hear offline read-aloud control
    │   └── TransitionOverlay.tsx # Cloud wipe & random unit-adventure transitions
    ├── data/                   # i18n decks, locales, countries
    ├── engine/                 # World catalog, generators, Elo, progression, QA tests
    ├── screens/
    │   ├── OnboardingFlow.tsx  # First-run setup, age gate, starter calibration
    │   ├── WorldMapScreen.tsx  # Home map, Start CTA, Unit tags, Showcase preview, Daily cards
    │   ├── SessionScreen.tsx   # Active interactive quiz/game loop
    │   ├── GrowthScreen.tsx    # Skill scores, radar/trends, activity insights
    │   ├── FriendsScreen.tsx   # 9-league weekly arena, invite rewards, live cloud duels
    │   └── MeScreen.tsx        # Profile, avatars, accessibility, backup, Ad Privacy & Preview
    ├── three/                  # Three.js spatial explorer objects & catalog
    └── utils/                  # Speech, audio feedback, clipboard, sanitizer
```

---

## Local Development & Commands

```bash
# Install dependencies
npm install

# Run development server (port 3000)
npm run dev

# Run all unit & QA regression tests
npx vitest run src/

# Type-check with TypeScript
npm run lint

# Build production bundle
npm run build

# Preview production bundle locally
npm run preview
```

---

## Environment Variables

Copy `.env.example` to `.env` (never commit real secrets or private keys). All `VITE_*` variables below are **public client identifiers**:

```env
# --- Play Store Google AdMob (public ad unit IDs) ---
# Leave unset during development to safely use Google's official test IDs.
VITE_ADMOB_TEST_MODE=false
VITE_ADMOB_REWARDED_UNIT_ID=ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY
VITE_ADMOB_INTERSTITIAL_UNIT_ID=ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY
VITE_ADMOB_NATIVE_UNIT_ID=ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY
VITE_ADMOB_APP_OPEN_UNIT_ID=ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY
VITE_ADMOB_BANNER_UNIT_ID=ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY

# --- Optional Web AdSense / H5 Games Ads ---
VITE_ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXXXXXX
VITE_ADSENSE_NATIVE_SLOT_ID=YYYYYYYYYY
VITE_ADS_DISABLED=false

# --- Optional Frequency-Cap Tuning (no code changes needed) ---
VITE_AD_REWARDED_MAX_PER_DAY=5
VITE_AD_INTERSTITIAL_MIN_SESSIONS=2
VITE_AD_INTERSTITIAL_INTERVAL=2
VITE_AD_INTERSTITIAL_COOLDOWN_SEC=180
VITE_AD_INTERSTITIAL_MAX_PER_DAY=6
VITE_AD_APP_OPEN_COOLDOWN_HOURS=4
VITE_AD_APP_OPEN_MAX_PER_DAY=2
```

---

## Firebase Sync & Live Social Competition

- **Guest-First Local Persistence:** All progress saves locally in `localStorage` immediately so the app works offline with zero sign-in friction.
- **Optional Google Sign-In Sync:** Signed-in users sync progress seamlessly to Cloud Firestore (`loadUserCloudProgress` / `mergeLocalAndCloudState`).
- **Weekly Leagues & Live Cloud Duels:** `FriendsScreen.tsx` automatically pulls real signed-in cloud players (`fetchWeeklyCohortLeague`) and recent duel rooms (`fetchMyRecentDuels`). Sample learners only fill empty league seats so the 12-player weekly arena stays lively while your real user base grows.

---

## Monetization & Ad Revenue Guide

KnowIQ comes pre-wired with **all 5 Google AdMob formats** plus web AdSense / H5 Games Ads bridges and a safe in-app **Test Preview Mode** when no live ad unit IDs are configured.

### Built-In Ad Placements

| Format | Trigger / Location | Preview Behavior | Live Behavior |
| --- | --- | --- | --- |
| **Rewarded Video (5s)** | Daily Workout completion (`+10 Bonus Sparks`), Daily Quest Chest bonus (`+10 Bonus Sparks`), Free Boosts (`+10 Sparks`, `+1 Heart`, `Streak Freeze`), Session (`+1 Free Hint`, `Out of Hearts`, `2× Sparks & +50% XP`) | 5s countdown `AdOverlayModal` with early-exit confirmation | Capacitor AdMob Rewarded or Google H5 `adBreak('reward')` |
| **Interstitial (3s)** | Natural post-session break (skips Day-1/Starter, live duels, and Under-13) | 3s countdown `AdOverlayModal` | Capacitor AdMob Interstitial or Google H5 `adBreak('next')` |
| **Native Feed Card** | Scroll feeds on **Growth**, **Friends**, and **Me → Preview Ads** *(Home feed intentionally kept clean)* | Branded `Ad` preview card with disclosure & hide button | Live Google AdSense fluid slot or AdMob Native unit |
| **App Open Ad** | Returning from background (4h cooldown, max 2/day, never Day-1) | Triggered safely in native builds only | Capacitor AdMob App Open |
| **Adaptive Banner** | Bottom anchor outside active quiz sessions & onboarding | Active in native Capacitor builds | Capacitor AdMob Adaptive Banner |

### Live Preview Inside the App

Open **Me → Ad Privacy & Boosts → Preview Ads** (available for 13+ profiles) to inspect:
- Active mode (`Test Preview` vs `Live`) and daily cap values
- **5s Rewarded** preview overlay button (does not consume real quotas)
- **3s Interstitial** preview overlay button
- Live inline **Native Feed** card (`me_feed`)

### How to Safely Increase Ad Revenue

1. **Use Real AdMob Mediation (Best Revenue Multiplier):** In your AdMob dashboard, add bidding/waterfall mediation partners (**Unity Ads**, **AppLovin**, **ironSource / LevelPlay**, **Meta Audience Network**, **Pangle**). Multiple networks bidding on every impression typically boosts eCPM far more than adding extra forced ads.
2. **Focus on High-eCPM Rewarded Videos:** Rewarded videos pay the highest eCPM and improve retention because users *choose* to watch them. You can safely raise `VITE_AD_REWARDED_MAX_PER_DAY` (e.g., `8` or `10`) as you add more useful Spark/XP rewards.
3. **Tune Interstitials Carefully via Env Vars:** Gradually test `VITE_AD_INTERSTITIAL_INTERVAL=2` and `VITE_AD_INTERSTITIAL_COOLDOWN_SEC=120`–`180`, keeping `VITE_AD_INTERSTITIAL_MIN_SESSIONS>=2` so new users don't uninstall on Day 1.
4. **Why You Shouldn't Spam Forced Ads:** Placing forced popups on every tap or stacking multiple banners violates Google AdMob/Play policies, triggers invalid-traffic account limits or bans, and hurts retention (lowering lifetime revenue per user). Rewarded + well-paced interstitials + native cards + mediation earns more long-term.
5. **Add Web Monetization:** Create a Google AdSense account (and apply for H5 Games Ads if publishing a web portal build), then set `VITE_ADSENSE_CLIENT_ID` and `VITE_ADSENSE_NATIVE_SLOT_ID`.
6. **Optional IAP Upgrade:** Consider pairing ads with a one-time **"Remove Forced Ads"** purchase (`adFree: true` is already supported by `areAdsAllowed` in `src/ads/adManager.ts`) to monetize power users who dislike ads.

---

## Child Safety & Privacy

- **COPPA & Google Play Families Policy Gate:** Learners explicitly under 13 (**Safe Explorer Mode**) automatically see **zero** commercial ads (no rewarded, interstitial, app-open, banner, or native ads) and social/invite actions stay behind the **Parent Gate**.
- **Consent Control:** Learners 13+ can switch between **Personalized Ads** and **Non-Personalized Ads** anytime in **Me → Ad Privacy & Boosts**.
- **Data Portability:** Full local JSON backup export/import is built into **Me**.
- **No Hardcoded Secrets:** Only public AdMob/AdSense unit IDs belong in `VITE_*` client env vars.

---

## PWA & Android Release Checklist

1. Set your real public `VITE_ADMOB_*` IDs (and optional `VITE_ADSENSE_*` / `VITE_AD_*` cap vars) with `VITE_ADMOB_TEST_MODE=false` for production builds.
2. Verify `capacitor.config.json` keeps `"overlaysWebView": false` so Android status-bar icons never overlap the header.
3. Run `npx vitest run src/ && npm run lint && npm run build`.
4. Confirm AdMob **app-ads.txt** is hosted on your store developer website domain.
5. Test with **Google Test Ad IDs** during QA before switching to live ad units on Google Play.
6. Update your store privacy policy, Data Safety form, and Families Policy declaration to match your enabled ad networks.
