# KnowIQ — Daily Cognitive-Skills & Culture-Fair IQ Training App

> *Small challenges. Real progress. Built so anyone, anywhere, can understand and play in seconds.*

KnowIQ is a fast, offline-first, multi-language cognitive-skills training app built for **Web**, **installable PWA**, and **Android APK (Capacitor)**. Instead of wordy trivia or long English paragraphs, KnowIQ uses **vibrant, real-life animated visual, math, physics, memory, and spatial puzzles** that adapt automatically to every learner's intelligence level.

If you are opening this repository for the first time, this guide explains **everything**: how the app looks and feels, how users move through it, how questions are generated and graded, what database it uses, how the folders are organized, and how to build the latest Android APK safely.

---

## Table of Contents

1. [Best Top Things (Standout Features)](#best-top-things-standout-features)
2. [UI/UX Design System](#uiux-design-system)
3. [User Flow](#user-flow)
4. [Flow of Questions & Adaptive Intelligence Engine](#flow-of-questions--adaptive-intelligence-engine)
5. [Complete Catalog of Question Types](#complete-catalog-of-question-types)
6. [Database, Persistence & Security Rules](#database-persistence--security-rules)
7. [Project Structure & Architecture](#project-structure--architecture)
8. [Android APK Readiness & Build Guide](#android-apk-readiness--build-guide)
9. [QA Testing & Verification Report](#qa-testing--verification-report)
10. [Local Development & Commands](#local-development--commands)
11. [Environment Variables, Monetization & Child Safety](#environment-variables-monetization--child-safety)

---

## Best Top Things (Standout Features)

- **Zero-Language-Barrier Puzzles (≥70% Visual/Math/Spatial/Memory):** Inspired by Mensa, WAIS, Raven's Matrices, Aon cut-e, and Human Benchmark — minimal English required to understand any puzzle.
- **Vibrant Real-Life Motion Graphics:** 11 flagship animated puzzle boards crafted with realistic materials: ivory origami paper, brushed brass/copper/steel gears, glowing fiber-optic switch pipes, midnight-slate light pads, polarized glass orbs, walnut & brass Tower of London pegs, and borosilicate glass beakers with sloshing turquoise water.
- **True Intelligence-Adaptive Daily Blitz & Mind-Opener:** Every player's **Daily Blitz** (5-puzzle challenge), **Daily Twist**, **3-Min Workout**, and world rounds dynamically scale difficulty (`Tier 1–5`) from their real Elo cognitive ratings and age mode — never a one-size-fits-all static quiz.
- **Unpredictable Randomization:** Every session uses high-entropy crypto-mixed seeds (`createFreshSessionSeed()`), recent-variant avoidance (`knowiq_recent_variants_v1`), shuffled options, varied gear tooth ratios, and color-permuted planning boards so patterns never feel repetitive or memorizable.
- **1-Second Visual Cue + Soft Focus Timer:** Every puzzle starts with a tiny animated icon cue (instant comprehension without reading) and a calm, non-punishing timer bar that awards bonus Focus XP for crisp answers without locking anyone out.
- **Top-Bar Stem-Only Audio:** A clean, distraction-free Listen button in the top bar reads only the short question prompt aloud (tap to stop), supporting **15 global languages**.
- **Strict Sequential Worlds + Showcase Previews:** 12 themed worlds with Cloud Wipe world transitions, 4 non-repeating random avatar adventure transitions between units, and locked Showcase Preview browsing so real progress stays protected.
- **Offline-First & Guest-Ready:** Works immediately with zero login via `localStorage`, plus optional Google Sign-In for Firestore cloud sync, weekly cohort leagues, and live head-to-head seeded duels.
- **Full-Screen Level-Up Celebration:** Smooth 2.5-second celebratory transition when returning Home after finishing a task, paired with Streak, XP, and Skill Score kept cleanly front-and-center.
- **Built-In Child Safety (COPPA):** Under-13 Safe Explorer Mode disables all commercial ads and gates social/invite features behind a Parent Gate.

---

## UI/UX Design System

| Pillar | Design Choice |
| --- | --- |
| **Color System (60-30-10 Calm-Focus)** | Neutral soft canvas (`#F6F5FB` light / `#0B0E17` dark), calm structural surfaces, and vibrant violet (`#5B3CF5` / `#6D3DF5`) + teal (`#0D9488`) + amber (`#D97706`) accents. High-contrast support included. |
| **Typography** | `Bricolage Grotesque` (display headers), `Plus Jakarta Sans` (body/UI), `Mukta` / `Mukta Vaani` (Devanagari & Gujarati clarity). |
| **Core HUD Numbers** | Exactly **3 primary numbers** stay visible across the app: **Streak**, **XP**, and **Skill Score**. |
| **Navigation (5 Bottom Tabs)** | 1. **Home** (World Map + Direct Start CTA) · 2. **Growth** (Skill scores & trends) · 3. **Friends** (Leagues & seeded duels) · 4. **Me** (Profile, avatars, backup, settings) · 5. **Practice** (Spatial Lab, Daily Blitz, Daily Twist, 12-Domain Check, extra drills). |
| **Mobile-First Safe Areas** | Full top/bottom notch and gesture-bar padding (`viewport-fit=cover`, `--kq-safe-top`, `--kq-safe-bottom`, Capacitor `overlaysWebView: false`). |
| **Real-Life Motion Graphics** | SVG linear/radial metallic & glass gradients, specular rim highlights, involute-style procedural gear paths, clipped water meniscus slosh, and GPU-composited CSS animations (`transform`/`opacity` only). |
| **Motion Accessibility** | Every physics animation obeys both system `prefers-reduced-motion: reduce` and the in-app Reduced Motion toggle. |
| **Text Comfort** | Two clean choices in **Me → Comfort & Accessibility**: **Normal** or **Large** (no cramped tiny text). |
| **Avatars & Identity** | Studio avatar gallery (60 portraits + custom user photo support) housed cleanly inside the **Edit Avatar** modal from the profile header, complete with **6 prestige branded 3D avatar frames**. |

---

## User Flow

```text
First Launch (New User)
  │
  ▼
[2-Step Onboarding & Age Gate] ──► Under 13? Activates Safe Explorer Mode (0 ads + Parent Gate)
  │
  ▼
[5-Item Starter Calibration] ──► Computes initial Elo ratings across core pillars
  │
  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                              HOME (World Map)                                │
│   Direct "Start" CTA  •  Streak / XP / Skill Score  •  12 Worlds (Showcase)  │
└──────┬───────────────────┬───────────────────┬───────────────────┬───────────┘
       │                   │                   │                   │
       ▼                   ▼                   ▼                   ▼
 [Task Session]       [Practice Tab]      [Growth Tab]       [Friends & Me]
  • 1s motion cue      • Daily Blitz       • Skill Index      • Weekly League
  • Soft focus timer   • Daily Twist       • 13-Area Elo      • Live Cloud Duels
  • Top-bar Listen     • 3D Spatial Lab    • Mobile-first     • Avatar & Frames
  • Socratic nudge     • 12-Domain Check     clean cards      • JSON Backup/Sync
       │               • Mistake Review                       • Language / Theme
       ▼
 [Task Complete Screen]
  • Primary: Continue & Watch Ad (2x)
  • Quiet secondary icons: Challenge & Share
       │
       ▼
 [2.5s Full-Screen Level-Up Celebration] ──► Returns to Home with updated progress
```

---

## Flow of Questions & Adaptive Intelligence Engine

Every single puzzle session follows a strict, learner-friendly lifecycle:

1. **Unpredictable Seed Mixing**
   - `createFreshSessionSeed()` mixes Web Crypto entropy (`crypto.getRandomValues`), `Date.now()`, and an incrementing prime counter.
   - `knowiq_recent_variants_v1` tracks the last 42 played variant IDs in `localStorage` so consecutive rounds avoid repeating the same pattern.
2. **Adaptive Difficulty (Elo Engine — `src/engine/eloEngine.ts`)**
   - Every user has a live **rating (`600–1600`)** across cognitive areas (`areaProgress`).
   - Question selection maps rating to **Difficulty Levels `1–5`**:
     - Level 1: `< 860` (Foundation)
     - Level 2: `860–959` (Developing)
     - Level 3: `960–1059` (Skilled)
     - Level 4: `1060–1159` (Advanced)
     - Level 5: `≥ 1160` (Master)
   - **Safety Net:** Two misses in a row gently steps difficulty down by 1; >85% recent accuracy steps difficulty up by 1.
   - **Kids Mode Guard:** `tiny` and `little` modes cap Daily Blitz & assessments gently at Levels `1–2`; `explorer` caps at Level `4`.
3. **Intelligence-Adaptive Daily Blitz (`src/engine/dailyPuzzle.ts`)**
   - `buildGlobalDailyPuzzle(dateKey, language, options)` and `buildDailyMindOpener(...)` compute each player's weighted **Intelligence Tier (`1–5`)** via `resolveDailyIntelligenceLevel(areaProgress, ageMode)`.
   - Each of the 5 Daily Blitz slots adapts independently to that slot's cognitive area rating (`fluid`, `quantitative`, `visual_spatial`, `working_memory`, `processing_speed`) and rotates puzzle families unpredictably when `mixSeed` is passed (as `App.tsx` now does on every launch).
   - Calling `buildGlobalDailyPuzzle(dateKey, language)` *without* options remains deterministic for global calendar-date parity tests.
4. **Strict Readability & Option-Scaling Rules (Automatically Tested)**
   - **Prompt length:** `≤ 9 words` across every task, Daily Blitz, Workout, and Assessment.
   - **MCQ option length:** `≤ 6 words` per option.
   - **Dynamic option count:** `3` options for Easy/Kids, `4` for Normal, `5` for Hard/Boss/Mystery.
   - **Puzzle floor:** `≥ 70%` pure visual, arithmetic, spatial, pattern, or memory puzzles everywhere.
5. **In-Question Feedback Loop**
   - **1-second icon motion cue** plays on entry (`QuestionMotionCue`).
   - **Soft Focus Timer bar** (`SoftFocusTimerBar`) rewards quick focus with `+2 Focus XP` without locking the question at zero.
   - **First-miss Socratic Nudge:** On the first miss in learning rounds, no heart is lost — the learner gets a calm visual clue to retry before seeing the full step-by-step explanation.
   - **Post-answer reveal:** Interactive boards animate their proof (e.g., gears all spin at real inverse tooth-ratio speeds, tilted water jar settles flat to the gravity horizon, rotation shape turns to match).

---

## Complete Catalog of Question Types

### A. 11 New Vibrant Real-Life Animated Puzzles (`iqExtraGenerators.ts` + `IqExtraPuzzleBoards.tsx`)

| # | Type | Real-Life Visual / Material | Cognitive Skill Trained |
| --- | --- | --- | --- |
| 1 | `PAPER_FOLD` | Ivory origami sheet with dashed fold creases & hole punches | Mental reflection & spatial folding |
| 2 | `GEAR_TRAIN` | Brushed brass, copper, steel, teal & cobalt meshed gears (driver spins first; all spin at real tooth ratios on reveal) | Mechanical reasoning, parity & ratios |
| 3 | `SWITCH_CODE` | Dark fiber-optic routing hub with glowing animated cables | Permutation decoding & code tracing |
| 4 | `CORSI_SPAN` | Midnight-slate arcade light pads flashing in sequence | Spatial working memory (forward & reverse) |
| 5 | `SPATIAL_ADDITION` | Polarized blue/amber glass orbs; same-color overlaps cancel | Visual-spatial merging (WAIS-5 XOR style) |
| 6 | `FLANKER_ARROWS` | Cockpit spotlight arrow strip with distracting flankers | Selective attention & inhibition |
| 7 | `GO_NOGO` | Glossy teal circle (TAP) vs crimson square (SKIP) timed burst | Impulse control & reaction speed |
| 8 | `TOWER_OF_LONDON` | Walnut stand, brass pegs & lacquered spheres (BFS-verified optimal moves + shuffled color mapping) | Executive planning & lookahead |
| 9 | `TRAIL_MAKING` | Indigo constellation nodes connected `1 → A → 2 → B` | Alternating attention & mental switching |
| 10 | `VISUAL_NBACK` | Frosted updating grid comparing current tile to 1 or 2 steps back | Continuous working-memory updating |
| 11 | `WATER_LEVEL` | Borosilicate glass beaker tilted at various angles with turquoise sloshing meniscus | Gravity horizon physics |

### B. 7 Culture-Fair Core IQ Families (`iqGenerators.ts` + `IqPuzzleBoards.tsx`)

| Type | Description |
| --- | --- |
| `DOMINO_SEQUENCE` | Visual domino dot-math & progression patterns |
| `NUMBER_MATRIX` | 2×2 / 3×3 arithmetic grids and number pyramids |
| `SYMBOL_ALGEBRA` | Visual equations (`● + ● = 12`, `● + ▲ = 17`, `▲ = ?`) |
| `CHIMP_TEST` | Human Benchmark style numbered squares hidden after flash (tap `1 → N`) |
| `DIGIT_SPAN` | Forward and reverse working-memory digit recall |
| `FEATURE_MATCH` | Spot-the-changed-tile or same/different rapid comparison |
| `CUBE_NET` | Mental 3D cube folding with mathematically validated opposite/adjacent faces |

### C. Interactive, Classic & 3D Spatial Boards

- **3D Spatial Explorer Lab (`OBJECT_3D_CHALLENGE`):** Interactive Three.js cube builders, rotation checks, top views, shadow detective, and memory shelf scenes.
- **Classic Interactive Mechanics:** `PATTERN_MATRIX` (3×3 Raven-style matrices), `ROTATION_CHOICE` (animated polyomino turns), `MEMORY_GRID`, `BALANCE_SCALE`, `PATH_TRACE` (rover route), `LOGIC_DEDUCTION`, `GROUP_SORT`, `ORDER_SEQUENCE`, `PAIRS_MATCH`, `SYMBOL_SEARCH`, `RULE_SWITCH`, `STROOP_SPRINT`, `SENTENCE_BUILD`.

---

## Database, Persistence & Security Rules

KnowIQ uses an **offline-first hybrid database architecture**:

### 1. Local On-Device Storage (`localStorage`) — Works 100% Offline

| Key | Purpose |
| --- | --- |
| `knowiq_web_state_v2` | Main app state: profile, language, ageMode, theme, XP, streak, sparks, world progress, 13-area Elo ratings (`areaProgress`), review entries, avatar recipe |
| `knowiq_recent_variants_v1` | Rolling window of the last 42 played puzzle variant IDs for anti-repetition |
| `knowiq_streak_milestones_v1` | Claimed streak milestone celebrations |
| `knowiq_comeback_claimed_v1` | Date key for claimed comeback welcome bonus |
| `knowiq_reminder_sent_v1` | Daily local streak reminder deduplication |
| `knowiq_ad_ledger_v1` | Daily ad impression counters for policy-safe frequency caps |
| `knowiq_ad_consent_v1` | User's ad privacy preference (`personalized` / `non_personalized`) |

Users can also export/import a complete **JSON backup** inside **Me** at any time.

### 2. Cloud Firestore (Optional Cross-Device Sync & Live Multiplayer)

- **Config:** `firebase-applet-config.json` (initializes Firestore using explicit `firestoreDatabaseId` — never relies on `(default)`).
- **Schema Blueprint:** `firebase-blueprint.json`
- **Security Rules:** `firestore.rules` (global default deny catch-all, strict field whitelisting, type/bounds checks, `request.time` timestamp validation, email-verification checks on mutations, and query `limit(...)` caps).

| Collection Path | Document | Access Control |
| --- | --- | --- |
| `/users/{userId}` | `UserProgressDoc` — profile preferences, XP, streaks, worlds, 13-area Elo ratings, review entries *(no PII, no base64 blobs)* | Owner read/write only (`auth.uid == userId`) |
| `/users/{userId}/private/{docId}` | `UserPrivateAccount` — isolated Google email & display name | Owner read/write only |
| `/leagueEntries/{userId}` | `LeagueEntry` — non-PII weekly cohort standing for signed-in 13+ learners | Signed-in read (`limit <= 30`), owner write only |
| `/challenges/{roomCode}` | `ChallengeRoom` — share-code seeded head-to-head duel room (`WAITING → ACTIVE → FINISHED` terminal lock) | Single-room `get` by code, participant-scoped `list`, strict role-based transitions |

> **Security Note:** Please review `firestore.rules` and `firebase-blueprint.json` carefully before deploying broadly or changing collections, and keep in mind that `firestore.rules` should always be re-linted and redeployed after any schema update.

---

## Project Structure & Architecture

```text
├── index.html                        # Entry HTML, viewport-fit=cover, SEO/JSON-LD, boot loader
├── capacitor.config.json             # Android WebView, StatusBar (overlaysWebView: false), SplashScreen
├── firebase-applet-config.json       # Firebase project & explicit Firestore database ID config
├── firebase-blueprint.json           # Firestore JSON schema definitions
├── firestore.rules                   # Hardened Firestore security rules
├── vite.config.ts                    # Vite 8 + Tailwind v4 + PWA (auto-disabled for APK) + chunk splitting
├── scripts/
│   ├── build-apk.sh                  # Mac/Linux one-command latest APK builder (Capacitor 6)
│   └── build-apk.bat                 # Windows one-command latest APK builder (Capacitor 6)
├── public/                           # PWA icons, robots.txt, sitemap.xml, app-ads.txt, static media
├── app/                              # ⚠️ LEGACY Kotlin project — DO NOT BUILD OR MODIFY
└── src/
    ├── App.tsx                       # Root shell, navigation, cloud sync, Daily Blitz & ad orchestration
    ├── firebase.ts                   # Firebase SDK initialization (explicit DB ID) + Google popup sign-in
    ├── index.css                     # Tailwind v4 tokens, Calm-Focus palette, safe areas, physics keyframes
    ├── types/
    │   └── knowiq.ts                 # Shared TypeScript interfaces, QuestionType & VisualPayload unions
    ├── cloud/
    │   └── knowiqCloud.ts            # Firestore merge/sync, weekly leagues, live duel rooms
    ├── ads/
    │   ├── adConfig.ts               # Official Google test IDs, env overrides, frequency caps
    │   └── adManager.ts              # COPPA gate, daily ledger, AdMob / H5 / AdSense bridges
    ├── components/
    │   ├── IqExtraPuzzleBoards.tsx   # 11 vibrant real-life animated SVG/CSS puzzle boards
    │   ├── IqPuzzleBoards.tsx        # 7 core culture-fair IQ puzzle boards
    │   ├── IqCueAndTimer.tsx         # 1-second animated icon cue + Soft Focus Timer bar
    │   ├── QuestionVisuals.tsx       # Unified router for all interactive question mechanics
    │   ├── InteractiveMechanics.tsx  # Balance, Logic Grid, Path Trace, Sort, Rule Switch, Stroop
    │   ├── Object3DPuzzleStage.tsx   # Lazy-loaded Three.js 3D spatial challenge stage
    │   └── ...                       # Modals, badges, error boundary, transitions, StreakFlame
    ├── engine/
    │   ├── iqExtraGenerators.ts      # Math/BFS/physics-verified generators for the 11 new puzzles
    │   ├── iqGenerators.ts           # Culture-fair IQ generators + createUnpredictableSeed()
    │   ├── seedBank.ts               # Adaptive session, assessment, workout & review builders
    │   ├── dailyPuzzle.ts            # Intelligence-adaptive Daily Blitz & Daily Twist engine
    │   ├── eloEngine.ts              # Elo rating, safety net, stars, skill index calculations
    │   ├── generators.ts             # Classic Matrix, Rotation, Memory, Series, Search generators
    │   ├── interactiveGenerators.ts  # Balance, Path, Sort, Logic generators
    │   ├── object3dGenerators.ts     # 3D Spatial Lab builder
    │   ├── mindverseCatalog.ts       # 12 cognitive parameter worlds × 8 named games (96 total)
    │   ├── worldCatalog.ts           # 12 worlds × units × task progression specs
    │   ├── qa.test.ts                # 57 QA regression tests (word caps, math proofs, APK invariants)
    │   └── engine.test.ts            # 19 core Elo, daily parity, router & progression tests
    ├── screens/
    │   ├── OnboardingFlow.tsx        # 2-step setup, age gate & starter calibration
    │   ├── WorldMapScreen.tsx        # Home map, direct Start button, Showcase preview
    │   ├── SessionScreen.tsx         # Active puzzle loop (top-bar stem-only Listen, grading, nudges)
    │   ├── PracticeScreen.tsx        # 5th bottom tab: Daily Blitz, Twist, 3D Lab, 12-Domain Check
    │   ├── GrowthScreen.tsx          # Mobile-friendly Skill Index & cognitive progress charts
    │   ├── FriendsScreen.tsx         # Weekly cohort leagues, invite rewards, live duels
    │   └── MeScreen.tsx              # Profile, avatar modal + 6 3D frames, backup, comfort & ad controls
    ├── data/                         # 15-language UI decks, locales, country lists
    ├── three/                        # Three.js meshes & spatial scene helpers
    └── utils/                        # Web Speech TTS, haptics/audio, clipboard, sanitizer
```

---

## Android APK Readiness & Build Guide

### QA Verdict: Will the APK run properly?
**Yes — core gameplay, offline puzzles, animations, 3D Spatial Lab, audio read-aloud, and local persistence are ready for Android APK builds.**

We verified the Capacitor build (`VITE_BUILD_TARGET=capacitor npm run build`):
- ✅ Builds cleanly with zero errors into `dist/` (all chunks + `src/assets/` copied properly).
- ✅ PWA service worker is automatically disabled during APK builds so stale cached bundles never appear on phones.
- ✅ `capacitor.config.json` keeps `"androidScheme": "https"`, `"allowMixedContent": false`, and `"overlaysWebView": false` (prevents status bar overlap).
- ✅ `index.html` includes `viewport-fit=cover` for notched displays and gesture bars.
- ✅ `scripts/build-apk.sh` and `scripts/build-apk.bat` automatically inject the AdMob `APPLICATION_ID` into `AndroidManifest.xml`.
- ✅ Zero `window.alert`, `window.confirm`, or `window.open` calls exist in `src/`.

### Two Honest APK Notes to Know Before Publishing
1. **Google Sign-In inside Android WebView:** `src/firebase.ts` currently uses `signInWithPopup`. On mobile web browsers/PWA it works directly; inside a packaged Android WebView APK, popup OAuth windows can be restricted by Android unless paired with a native Google Sign-In Capacitor plugin. **Guest / offline mode works 100% smoothly in the APK without sign-in.**
2. **APK Size Tip:** `dist/assets/aistudio/A1_2710084b.mp4` (~22 MB) is included when Vite copies `public/`. Removing or externally hosting large unused videos before final Play Store release will shrink your APK/AAB significantly.

### Building the Latest Android APK
> **Critical Warning:** Never run `./gradlew` at the repository root — that builds the old legacy Kotlin project inside `app/`. Always use the scripts below so Capacitor packages **`src/`**.

- **Mac / Linux:**
  ```bash
  npm run build:apk
  ```
- **Windows:**
  ```bat
  scripts\build-apk.bat
  ```
- **GitHub Actions (zero local Android SDK needed):** Push to `main` or run **Actions → Build KnowIQ Android APK → Run workflow**, then download **`KnowIQ-latest-debug.apk`**.

Always **uninstall any older KnowIQ APK** from your phone before installing the new one.

### Building a Signed Play Console Release (`.aab`, v1.0.6 / build 7)
- **Verify an existing keystore against release 6 (`1.0.5`) SHA-1:** `bash scripts/verify-upload-key.sh /path/to/upload.jks [alias]`
- **Lost the upload key?** Generate a fresh key + reset certificate with `npm run android:verify-key -- --generate ./keystore-out`, then upload `upload_certificate.pem` in **Play Console → App integrity → App signing → Request upload key reset**.
- **Build signed `.aab` + `.apk` locally:** `ANDROID_KEYSTORE_PATH=... ANDROID_KEYSTORE_PASSWORD=... ANDROID_KEY_ALIAS=upload ANDROID_KEY_PASSWORD=... npm run build:aab` *(pass `EXPECTED_UPLOAD_SHA1=SKIP` after a key reset and `ANDROID_APP_ID=...` if your Play listing package name differs from `com.knowiq.app`).*
- **GitHub Actions (signed release):** Add `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` to Repository Secrets and run **Actions → Build Signed KnowIQ Release AAB (Google Play)**.
- See [`STORE_RELEASE_NOTES.md`](./STORE_RELEASE_NOTES.md) for the full Play Console upload-key recovery checklist.

---

## QA Testing & Verification Report

### Latest Automated QA Run
- **Unit & QA Regression Suite (`npx vitest run src/`):** **76 / 76 tests passed** (`src/engine/qa.test.ts` + `src/engine/engine.test.ts`)
- **TypeScript Strict Check (`npm run lint` / `tsc --noEmit`):** **0 errors**
- **Production Web Build (`npm run build`):** **Clean**
- **Capacitor APK Web Bundle (`VITE_BUILD_TARGET=capacitor npm run build`):** **Clean**

### What Was Audited & Fixed in the Latest QA Pass
1. **Daily Blitz & Daily Twist Intelligence Calibration (Fixed):** Previously, `buildGlobalDailyPuzzle` and `buildDailyMindOpener` used fixed modulo difficulty (`2 + (puzzleNumber % 2)`). They now compute every slot's difficulty (`Tier 1–5`) directly from the learner's real Elo ratings (`areaProgress`) and age mode while mixing puzzle patterns unpredictably per launch via `createFreshSessionSeed()`.
2. **Gear Train Ratio Randomization (Fixed):** Ratio mode previously locked `16:8` (`2×`). It now draws from varied tooth pairs (`16:8`, `18:6`, `12:8`, `10:20`, `12:6`, `16:16`) so speed-ratio math stays fresh.
3. **Tower of London Color Permutation (Fixed):** Presets now randomly permute `R/G/B` assignments consistently across start and goal pegs so every run looks new while keeping the exact BFS-verified optimal move count.
4. **Word-Cap Compliance (Fixed):** Shortened Trail Making's prompt stem so 100% of generated questions strictly obey `≤ 9` words per prompt and `≤ 6` words per MCQ option.
5. **Memory Presence & Diversity Verification:** Confirmed high-entropy seeding produces unique session signatures across consecutive plays and injects visual/working-memory puzzles across ~82% of normal rounds (`MEMORY_GRID`, `CHIMP_TEST`, `DIGIT_SPAN`, `CORSI_SPAN`, `SPATIAL_ADDITION`, `VISUAL_NBACK`).

---

## Local Development & Commands

```bash
# Install dependencies
npm install

# Start dev server (http://localhost:3000)
npm run dev

# Run all 76 unit & QA regression tests
npx vitest run src/

# Type-check with TypeScript
npm run lint

# Build production web/PWA bundle
npm run build

# Build web bundle formatted for Capacitor Android APK (SW disabled)
npm run build:apk-web

# Build full debug Android APK (requires Node 20+, Java 17, Android SDK)
npm run build:apk
```

---

## Monetization & Ad Revenue Guide (Environment Variables & Child Safety)

Copy `.env.example` to `.env` (never commit secrets). All `VITE_*` variables are **public client IDs**:

- **AdMob (Native Android APK):** `VITE_ADMOB_TEST_MODE`, `VITE_ADMOB_REWARDED_UNIT_ID`, `VITE_ADMOB_INTERSTITIAL_UNIT_ID`, `VITE_ADMOB_NATIVE_UNIT_ID`, `VITE_ADMOB_APP_OPEN_UNIT_ID`, `VITE_ADMOB_BANNER_UNIT_ID` (defaults to safe official Google Test IDs during dev).
- **Web AdSense / H5 Games Ads:** `VITE_ADSENSE_CLIENT_ID`, `VITE_ADSENSE_NATIVE_SLOT_ID`, `VITE_ADS_DISABLED`.
- **Frequency Caps:** `VITE_AD_REWARDED_MAX_PER_DAY`, `VITE_AD_INTERSTITIAL_MIN_SESSIONS`, `VITE_AD_INTERSTITIAL_INTERVAL`, `VITE_AD_INTERSTITIAL_COOLDOWN_SEC`, `VITE_AD_INTERSTITIAL_MAX_PER_DAY`, `VITE_AD_APP_OPEN_COOLDOWN_HOURS`, `VITE_AD_APP_OPEN_MAX_PER_DAY`.
- **Child Safety:** Learners under age 13 automatically enter **Safe Explorer Mode** (zero commercial ads, Parent Gate on social/invite actions). Learners 13+ can switch between personalized and non-personalized ads anytime in **Me → Ad Privacy & Boosts**.
- **Pre-Release Checklist:** Verify `app-ads.txt` on your domain, test with Google Test Ad IDs, complete Play Console Data Safety & Families Policy declarations, and run `npx vitest run src/ && npm run lint && npm run build`.
