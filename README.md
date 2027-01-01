# KnowIQ — Daily Cognitive-Skills & Culture-Fair IQ Training App

> *Play smart. Grow sharper. Small 2-minute challenges with real, measurable progress — built for Web, installable PWA, and Android (Capacitor).*

**Current Version:** `1.0.6` (next Play Console build `7` after `1.0.5 / build 6`)  
**Platforms:** Web · Installable Offline PWA · Android APK / Signed Play Console AAB (`Capacitor 6`)  
**Languages:** 15 global languages with top-bar audio read-aloud

KnowIQ replaces wordy trivia and English-heavy riddles with **vibrant, real-life animated visual, math, physics, memory, and 3D spatial puzzles** that adapt automatically to every learner's cognitive level. Anyone opening this repository for the first time can understand **the entire product, design system, user flow, adaptive puzzle engine, share-card generator, database architecture, monetization setup, and Android Play Console release pipeline** from this single guide.

---

## Table of Contents

1. [Best Top Things (Standout Features)](#best-top-things-standout-features)
2. [UI/UX Design System & Offline Typography](#uiux-design-system--offline-typography)
3. [User Flow](#user-flow)
4. [Flow of Questions & Adaptive Intelligence Engine](#flow-of-questions--adaptive-intelligence-engine)
5. [Complete Catalog of Question Types](#complete-catalog-of-question-types)
6. [Viral Collector Share Cards & QR Invite Engine](#viral-collector-share-cards--qr-invite-engine)
7. [Database, Persistence & Security Rules](#database-persistence--security-rules)
8. [Project Structure & Architecture](#project-structure--architecture)
9. [Android APK Readiness & Build Guide](#android-apk-readiness--build-guide)
10. [Local Development & Commands](#local-development--commands)
11. [QA Testing & Verification Report](#qa-testing--verification-report)
12. [Monetization & Ad Revenue Guide](#monetization--ad-revenue-guide)

---

## Best Top Things (Standout Features)

- **Zero-Language-Barrier Puzzles (`≥ 70%` Visual / Math / Spatial / Memory):** Modeled after Raven's Matrices, Mensa, WAIS-5, Aon cut-e, and Human Benchmark — minimal reading needed to solve any task.
- **11 Flagship Real-Life Animated Puzzle Boards:** Realistic materials and physics crafted with procedural SVG gradients, specular rim lighting, and GPU-composited motion — ivory origami sheets, brushed brass/copper/steel meshed gears, glowing fiber-optic switch pipes, midnight-slate light pads, polarized glass orbs, walnut & brass Tower of London pegs, and tilted borosilicate glass beakers with sloshing water.
- **True Intelligence-Adaptive Daily Blitz & Daily Twist:** Every player's 5-puzzle **Daily Blitz**, **Daily Twist**, **3-Min Workout**, and world rounds dynamically scale difficulty (`Tier 1–5`) from their real Elo ratings (`areaProgress`) and age mode.
- **Unpredictable Anti-Repetition Randomization:** High-entropy seeds (`createFreshSessionSeed()` mixing Web Crypto + timestamp + prime counter), a rolling 42-item recent-variant window (`knowiq_recent_variants_v1`), shuffled options, varied gear tooth ratios, and color-permuted Tower of London presets.
- **1-Second Animated Icon Cue + Soft Focus Timer:** Every puzzle opens with an instant visual comprehension cue and a calm focus bar that rewards quick accuracy with `+2 Focus XP` without punishing slow thinkers.
- **Distraction-Free Top-Bar Audio:** Only a single quiet **Listen** button sits in the top bar during questions, reading just the short prompt aloud (tap to stop) in **15 languages**.
- **Collector-Grade Share Cards with Scannable QR Codes:** Sharing after a task or from **Friends** renders a crisp **1080×1350 (4:5)** editorial PNG card (3 live-switchable editions: **Obsidian**, **Ivory**, and **Cobalt**) with a real offline QR code, radial accuracy arc or Skill Index percentile bar, app download info, and `+15 Welcome Sparks` invite code — attached straight to your device's native share sheet.
- **Self-Hosted Offline Fonts:** Ships local `Plus Jakarta Sans` variable `.woff2` (`latin` & `latin-ext`), `Baloo 2`, and `Nunito` so typography loads crisply offline with zero CDN flash.
- **Strict Sequential 12-World Progression + Showcase Previews:** 12 themed worlds with smooth transitions, locked preview browsing, and a **2.5-second full-screen Level-Up Celebration** returning to Home.
- **Offline-First & Guest-Ready + Optional Cloud Sync:** Plays 100% offline with `localStorage`; optional Google Sign-In enables Firestore cloud sync, weekly cohort leagues, and live seeded head-to-head duels.
- **Built-In Child Safety (COPPA):** Under-13 learners automatically enter **Safe Explorer Mode** — zero commercial ads, Parent Gate protection, private keepsake cards only (no QR/invite/social sharing), and no public league exposure.

---

## UI/UX Design System & Offline Typography

| Pillar | Implementation |
| --- | --- |
| **Calm-Focus 60-30-10 Palette** | Soft neutral canvas (`#F6F5FB` light / `#0B0E17` dark), calm card surfaces (`#FCFDFE` / dark slate), purposeful violet (`#5B3CF5` / `#6D3DF5`), teal (`#0D9488`), amber (`#D97706`), and coral (`#E11D48`) accents — always paired with icons/labels for color-blind safety. |
| **Dual-Theme Support** | Tailwind v4 `@custom-variant dark (&:where(.dark, .dark *));` with synchronized semantic CSS variables (`--kq-*`). |
| **Typography (Offline-First)** | Self-hosted `Plus Jakarta Sans` (`public/fonts/plus-jakarta-sans-*.woff2`, weights `200–800`), local `Baloo 2` & `Nunito` (`/assets/knowiq/*.ttf`), plus `Mukta` & `Mukta Vaani` for Devanagari & Gujarati clarity. |
| **Core HUD Discipline** | **3 primary numbers** stay prominent: **Streak**, **XP**, and **Skill Score**. |
| **5 Bottom Navigation Tabs** | 1. **Home** (World Map + direct Start CTA) · 2. **Growth** (Skill Index & trends) · 3. **Friends** (Leagues, invites & live duels) · 4. **Me** (Profile, avatars, backup, settings) · 5. **Practice** (Daily Blitz, Daily Twist, 3D Spatial Lab, 12-Domain Check, Mistake Tune-Up). |
| **Mobile-First Safe Areas** | `viewport-fit=cover`, safe-area CSS insets (`--kq-safe-top`, `--kq-safe-bottom`), Capacitor `overlaysWebView: false`, and touch targets `≥ 44px`. |
| **Text Comfort** | Two clean sizes in **Me → Comfort & Accessibility**: **Normal** or **Large** (no cramped tiny mode). |
| **Motion Accessibility** | Physics animations use GPU-composited `transform`/`opacity` only and respect both system `prefers-reduced-motion: reduce` and the in-app Reduced Motion toggle. |
| **Avatars & Identity** | Studio portrait gallery (60 portraits + on-device custom face photo upload) inside **Edit Avatar**, paired with **6 prestige branded 3D frames**. |

---

## User Flow

```text
First Launch (New Learner)
  │
  ▼
[2-Step Onboarding & Age Gate] ──► Under 13? Activates Safe Explorer Mode (0 ads + Parent Gate)
  │
  ▼
[5-Item Starter Calibration] ──► Estimates initial Elo across core cognitive pillars
  │
  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                              HOME (World Map)                                │
│   Direct "Start" CTA  •  Streak / XP / Skill Score  •  12 Worlds (Showcase)  │
└──────┬───────────────────┬───────────────────┬───────────────────┬───────────┘
       │                   │                   │                   │
       ▼                   ▼                   ▼                   ▼
  [Task Session]      [Practice Tab]      [Growth Tab]      [Friends & Me]
  • 1s motion cue     • Daily Blitz       • Skill Index     • Weekly League
  • Soft focus timer  • Daily Twist       • 13-Area Elo     • Live Cloud Duels
  • Top-bar Listen    • 3D Spatial Lab    • Clean trends    • QR Invite Cards
  • Socratic nudge    • 12-Domain Check                     • Avatar & 6 Frames
  • Visual proof      • Mistake Review                      • JSON Backup/Sync
       │                                                    • Language / Theme
       ▼
  [Task Complete Screen]
  • Primary: Continue & optional Rewarded 2× Boost (13+)
  • Quiet secondary icons: Challenge (PNG Card) & Share (Card Studio)
       │
       ▼
  [2.5s Full-Screen Level-Up Celebration] ──► Returns Home with updated progress
```

---

## Flow of Questions & Adaptive Intelligence Engine

1. **Unpredictable Entropy & Anti-Repetition**
   - `createFreshSessionSeed()` mixes `crypto.getRandomValues`, `Date.now()`, and an incrementing prime counter so consecutive runs never share predictable patterns.
   - `knowiq_recent_variants_v1` keeps the last **42** played variant IDs in `localStorage` to avoid repeat puzzles.
2. **Adaptive Elo Rating (`src/engine/eloEngine.ts`)**
   - Tracks a live rating (`600–1600`) per cognitive area inside `areaProgress`.
   - Maps ratings to **Difficulty Tiers `1–5`**: Tier 1 (`<860`), Tier 2 (`860–959`), Tier 3 (`960–1059`), Tier 4 (`1060–1159`), Tier 5 (`≥1160`).
   - **Gentle Safety Net:** 2 consecutive misses step difficulty down by 1; `>85%` recent accuracy steps up by 1.
   - **Age Guardrails:** `tiny`/`little` cap Daily Blitz & assessments gently at Tiers `1–2`; `explorer` caps at Tier `4`.
3. **Intelligence-Adaptive Daily Blitz & Daily Twist (`src/engine/dailyPuzzle.ts`)**
   - `resolveDailyIntelligenceLevel(areaProgress, ageMode)` calculates the player's weighted difficulty tier.
   - Each of the 5 Daily Blitz slots adapts independently to its skill area (`fluid`, `quantitative`, `visual_spatial`, `working_memory`, `processing_speed`) and mixes puzzle families when passed a `mixSeed` from `App.tsx`.
   - Calling `buildGlobalDailyPuzzle(dateKey, language)` without options remains deterministic for calendar-parity testing.
4. **Strict Readability & Option-Scaling Rules (Auto-Tested)**
   - **Prompt cap:** `≤ 9 words` per prompt across every task, Daily Blitz, Workout, and Assessment.
   - **Option cap:** `≤ 6 words` per MCQ option.
   - **Dynamic option counts:** `3` (Easy/Kids) · `4` (Normal) · `5` (Hard/Boss/Mystery).
   - **Puzzle floor:** `≥ 70%` pure visual, math, pattern, spatial, or memory puzzles everywhere.
5. **In-Question Loop & Visual Proofs**
   - 1-second icon cue (`QuestionMotionCue`) → Soft Focus Timer (`+2 Focus XP` bonus) → First-miss Socratic nudge (no heart lost on learning rounds) → Animated visual proof reveal (meshed gears spin at exact tooth ratios, water meniscus settles horizontal, shapes rotate into alignment).

---

## Complete Catalog of Question Types

### A. 11 Real-Life Animated IQ Puzzles (`iqExtraGenerators.ts` + `IqExtraPuzzleBoards.tsx`)

| # | Type | Visual Material & Animation | Cognitive Skill |
| --- | --- | --- | --- |
| 1 | `PAPER_FOLD` | Ivory origami sheet with dashed fold creases & hole punches | Mental folding & reflection |
| 2 | `GEAR_TRAIN` | Brushed brass, copper, steel, teal & cobalt meshed gears (driver spins first; inverse tooth-ratio reveal) | Mechanical parity & ratios |
| 3 | `SWITCH_CODE` | Dark fiber-optic routing hub with animated signal cables | Permutation decoding |
| 4 | `CORSI_SPAN` | Midnight-slate light pads flashing in forward/reverse order | Spatial working memory |
| 5 | `SPATIAL_ADDITION` | Polarized blue/amber glass orbs; matching overlaps cancel | Visual merging (WAIS-5 XOR) |
| 6 | `FLANKER_ARROWS` | Cockpit spotlight arrow strip with distracting flankers | Selective attention |
| 7 | `GO_NOGO` | Glossy teal circle (TAP) vs crimson square (SKIP) timed burst | Impulse inhibition |
| 8 | `TOWER_OF_LONDON` | Walnut stand, brass pegs & lacquered spheres (BFS-verified optimal moves + permuted colors) | Executive planning |
| 9 | `TRAIL_MAKING` | Indigo constellation nodes connected `1 → A → 2 → B` | Alternating attention |
| 10 | `VISUAL_NBACK` | Frosted updating grid matching current tile to 1–2 steps back | Continuous memory updating |
| 11 | `WATER_LEVEL` | Tilted borosilicate beaker with sloshing turquoise meniscus | Gravity horizon physics |

### B. 7 Culture-Fair Core IQ Families (`iqGenerators.ts` + `IqPuzzleBoards.tsx`)

| Type | Description |
| --- | --- |
| `DOMINO_SEQUENCE` | Visual domino dot-math & progression patterns |
| `NUMBER_MATRIX` | 2×2 / 3×3 arithmetic grids and number pyramids |
| `SYMBOL_ALGEBRA` | Visual symbol equations (`● + ● = 12`, `● + ▲ = 17`, `▲ = ?`) |
| `CHIMP_TEST` | Human Benchmark style numbered squares hidden after flash (tap `1 → N`) |
| `DIGIT_SPAN` | Forward and reverse working-memory digit recall |
| `FEATURE_MATCH` | Rapid spot-the-changed-tile / same-or-different comparison |
| `CUBE_NET` | Mental 3D cube folding with validated opposite/adjacent faces |

### C. 3D Spatial Lab & Classic Mechanics

- **3D Spatial Explorer Lab (`OBJECT_3D_CHALLENGE`):** Lazy-loaded Three.js cube builders, rotation matches, top views, shadow detective, and memory shelf scenes.
- **Classic Interactive Boards:** `PATTERN_MATRIX` (3×3 Raven-style matrices), `ROTATION_CHOICE`, `MEMORY_GRID`, `BALANCE_SCALE`, `PATH_TRACE`, `LOGIC_DEDUCTION`, `GROUP_SORT`, `ORDER_SEQUENCE`, `PAIRS_MATCH`, `SYMBOL_SEARCH`, `RULE_SWITCH`, `STROOP_SPRINT`, `SENTENCE_BUILD`.

---

## Viral Collector Share Cards & QR Invite Engine

Built in `src/utils/shareCardGenerator.ts`, `src/utils/shareLoop.ts`, `src/hooks/useUnifiedShare.ts`, `ShareStoryModal.tsx`, and `ShareAnywhereModal.tsx`:

- **1080×1350 (4:5) Editorial Poster Format:** Optimized for WhatsApp, Instagram, Telegram, X, Facebook, LinkedIn, Reddit, SMS, and Email — zero generic blurry-glass clutter, sharp Swiss hairline dividers, bold tabular typography, and real player avatars (on-device uploaded photo or studio 3D portrait, with monogram fallback).
- **3 Live-Switchable Collector Editions:**
  1. **Obsidian** — Matte carbon canvas with championship amber & emerald highlights.
  2. **Ivory** — Warm gallery paper with jet ink, royal cobalt, and teal editorial rules.
  3. **Cobalt** — Midnight sapphire with sculptural horizon arc and volt-lime highlights.
- **Visual Proof That Encourages Sharing:**
  - **Challenge Mode** (after finishing a task): Precision radial arc gauge swept to exact accuracy (`%`), 3-star seal, and rivalry prompt.
  - **Scorecard Mode** (Friends / Profile / Growth): Giant **Skill Index** numeral, strongest domain highlight, and global percentile progress bar (never shows `"0 Tasks"`).
- **Built-In Download Hook & Offline QR Code:** Every 13+ card renders a real, scannable **QR code** offline via `qrcode`, paired with `"Get KnowIQ Free · Web & Android · Works Offline · 15 Languages"`, the player's **INVITE CODE**, and **`+15 Welcome Sparks`**.
- **Clean Public Links (No `localhost` Leaks):** `resolvePublicShareOrigin()` honors `VITE_PUBLIC_APP_URL`, uses `window.location.origin` only on real public HTTP(S) hosts, and falls back to `https://knowiq.app` inside localhost / Capacitor WebViews (both invite and `/duel/` links).
- **3-Tier Native + Web + Fallback Sharing:** Directly attaches the PNG card file via Web Share API (`navigator.share({ files })`) or Capacitor Share plugin, preserving the full app-details message alongside the image. On desktop or unsupported browsers, `ShareAnywhereModal` opens with the **live card preview**, **theme switcher**, **Save PNG**, **Copy Image**, message preview, and all **8 social buttons**.
- **Under-13 Safe Explorer Mode:** Exports a private keepsake PNG only — hides QR code, invite code, public URLs, and social buttons.

---

## Database, Persistence & Security Rules

KnowIQ uses an **offline-first hybrid storage model**:

### 1. On-Device Storage (`localStorage`) — 100% Offline

| Key | Purpose |
| --- | --- |
| `knowiq_web_state_v2` | Main state: profile, language, ageMode, theme, XP, streak, sparks, world progress, 13-area Elo (`areaProgress`), review items, avatar recipe |
| `knowiq_recent_variants_v1` | Rolling 42-item variant window for anti-repetition |
| `knowiq_streak_milestones_v1` | Claimed streak milestone celebrations |
| `knowiq_comeback_claimed_v1` | Comeback welcome bonus claim date key |
| `knowiq_reminder_sent_v1` | Daily local reminder deduplication |
| `knowiq_ad_ledger_v1` | Daily ad impression counts for policy-safe caps |
| `knowiq_ad_consent_v1` | User ad privacy preference (`personalized` / `non_personalized`) |

Users can also export/import a complete **JSON backup** anytime from **Me**.

### 2. Cloud Firestore (Optional Cross-Device Sync & Multiplayer)

- **Config:** `firebase-applet-config.json` (uses explicit `firestoreDatabaseId` — never falls back to `(default)`).
- **Schema Blueprint:** `firebase-blueprint.json`
- **Hardened Rules:** `firestore.rules` (default deny catch-all, strict field whitelists, type/range checks, email-verification checks on mutations, `request.time` validation, and `limit(...)` query caps).
- **Write Safety:** `src/cloud/knowiqCloud.ts` runs recursive `stripUndefinedDeep` before every Firestore write (preventing `updateDoc` errors on optional fields like `bestTimeMs`), and never uploads on-device base64 face photos (`customPhotoDataUrl`).

| Collection Path | Document | Access Control |
| --- | --- | --- |
| `/users/{userId}` | `UserProgressDoc` — preferences, XP, streaks, worlds, Elo ratings, task records *(no PII, no base64 photos)* | Owner read/write only (`auth.uid == userId`) |
| `/users/{userId}/private/{docId}` | `UserPrivateAccount` — isolated email & display name | Owner read/write only |
| `/leagueEntries/{userId}` | `LeagueEntry` — non-PII weekly cohort standing for signed-in 13+ users | Signed-in read (`limit <= 30`), owner write only |
| `/challenges/{roomCode}` | `ChallengeRoom` — share-code seeded head-to-head duel (`WAITING → ACTIVE → FINISHED`) | Single-room `get` by code, participant-scoped `list`, strict role-based transitions |

> Always re-lint and redeploy `firestore.rules` whenever updating Firestore schemas or queries.

---

## Project Structure & Architecture

```text
├── index.html                        # Entry HTML, viewport-fit=cover, SEO/JSON-LD, boot screen
├── package.json                      # v1.0.6, build/lint/apk/aab/verify-key scripts
├── capacitor.config.json             # Android WebView, StatusBar (overlaysWebView: false), SplashScreen
├── firebase-applet-config.json       # Firebase project & explicit Firestore database ID
├── firebase-blueprint.json           # Firestore JSON schema blueprint
├── firestore.rules                   # Hardened Firestore security rules
├── STORE_RELEASE_NOTES.md            # Play Console upload-key recovery & release checklist
├── vite.config.ts                    # Vite 8 + Tailwind v4 + PWA (auto-disabled for APK)
├── .github/workflows/
│   ├── build-android-apk.yml         # CI Debug APK builder (Capacitor 6 + AdMob + Share)
│   └── build-android-release.yml     # CI Signed Play Console AAB/APK builder (via Secrets)
├── scripts/
│   ├── build-apk.sh / build-apk.bat  # One-command debug APK builders (Mac/Linux & Windows)
│   ├── build-release-aab.sh          # Signed Play Console .aab + .apk builder (SHA-1 preflight)
│   └── verify-upload-key.sh          # Verify .jks SHA-1 or generate reset upload_certificate.pem
├── public/
│   ├── fonts/                        # Self-hosted Plus Jakarta Sans variable .woff2 + LICENSE
│   └── ...                           # PWA icons, robots.txt, sitemap.xml, app-ads.txt, media
├── app/                              # ⚠️ LEGACY Kotlin project — DO NOT BUILD OR MODIFY
└── src/
    ├── App.tsx                       # Root shell, routing, cloud sync, Daily Blitz & ads
    ├── firebase.ts                   # Firebase SDK init (explicit DB ID) + Google sign-in
    ├── index.css                     # Tailwind v4 tokens, offline @font-face, physics keyframes
    ├── types/knowiq.ts               # Shared TypeScript interfaces & QuestionType unions
    ├── cloud/knowiqCloud.ts          # Firestore merge/sync, stripUndefinedDeep, leagues, duels
    ├── ads/                          # adConfig.ts (test IDs & caps) + adManager.ts (COPPA gate)
    ├── components/
    │   ├── IqExtraPuzzleBoards.tsx   # 11 real-life animated SVG/CSS puzzle boards
    │   ├── IqPuzzleBoards.tsx        # 7 core culture-fair IQ puzzle boards
    │   ├── IqCueAndTimer.tsx         # 1-second animated icon cue + Soft Focus Timer
    │   ├── Object3DPuzzleStage.tsx   # Lazy-loaded Three.js 3D spatial stage
    │   ├── QuestionVisuals.tsx       # Unified router for all interactive puzzles
    │   ├── ShareStoryModal.tsx       # Live-rendered 1080×1350 PNG card studio + 3 editions
    │   ├── ShareAnywhereModal.tsx    # Fallback share drawer: preview, theme switch, Save/Copy, 8 apps
    │   ├── CloudDuelLobbyModal.tsx   # Seeded multiplayer duel lobby (clean public URLs)
    │   └── AvatarRenderer.tsx        # Studio 3D portraits, custom photos & 6 branded frames
    ├── engine/
    │   ├── iqExtraGenerators.ts      # Math/BFS/physics-verified generators (11 new puzzles)
    │   ├── iqGenerators.ts           # Core IQ generators + createUnpredictableSeed()
    │   ├── dailyPuzzle.ts            # Intelligence-adaptive Daily Blitz & Daily Twist
    │   ├── eloEngine.ts              # Elo rating, safety net, stars & Skill Index
    │   ├── seedBank.ts               # Adaptive session, workout, assessment & review builders
    │   ├── worldCatalog.ts           # 12 worlds × units × task progression specs
    │   ├── qa.test.ts                # 59 QA regression tests (word caps, math, share, APK, keys)
    │   └── engine.test.ts            # 19 core Elo, daily parity, router & progression tests
    ├── hooks/                        # useAppRouter, usePWAInstall, useUnifiedShare
    ├── screens/                      # Onboarding, WorldMap, Session, Practice, Growth, Friends, Me
    ├── data/                         # 15-language UI decks, simple English, locales & countries
    ├── three/                        # Three.js meshes & spatial scene helpers
    └── utils/
        ├── shareCardGenerator.ts     # 1080×1350 QR-coded poster generator (Obsidian/Ivory/Cobalt)
        ├── shareLoop.ts              # Public URL resolver, 8 social channels & 3-tier share bridge
        ├── stateSanitizer.ts         # Safe state hydration & sanitization
        └── ...                       # Speech TTS, feedback audio, clipboard, countdowns
```

---

## Android APK Readiness & Build Guide

### Important Warning Before Building
> **Never run `./gradlew` at the repository root** — that builds the old legacy Kotlin project inside `app/`. Always use the Capacitor scripts below so **`src/`** is packaged.

### Building the Latest Android APK (Debug / Testing)
- **Mac / Linux:**
  ```bash
  npm run build:apk
  ```
- **Windows:**
  ```bat
  scripts\build-apk.bat
  ```
- **GitHub Actions (zero local Android SDK required):** Push to `main` or run **Actions → Build KnowIQ Android APK → Run workflow**, then download **`KnowIQ-latest-debug.apk`**. Both local scripts and CI now include `@capacitor/core@6`, `@capacitor/cli@6`, `@capacitor/android@6`, `@capacitor-community/admob@6`, and `@capacitor/share@6`.

Always **uninstall any older KnowIQ APK** from your phone before installing a new debug APK.

### Building a Signed Play Console Release (`.aab`, v1.0.6 / build 7)
1. **Check Package ID First:** Legacy `app/build.gradle.kts` uses `com.aistudio.knowiq.mrrizu`, while active `capacitor.config.json` uses `com.knowiq.app`. Confirm which package ID your Google Play Console listing uses — override via `ANDROID_APP_ID=...` if needed.
2. **Upload Key Status (`SHA1: AD:4E:A2:62:FD:49:EB:89:62:7D:6F:8D:82:88:44:70:C1:D8:7D:42`):**
   - No `.jks`/`.keystore` file, password, or release `6 (1.0.5)` git remote is stored in this repository (and `.gitignore` blocks `*.jks`, `*.keystore`, `*.pem`, `*.pepk`, `key.properties`, `*.aab`, `*.apk` from ever being committed).
   - **If you have the old `.jks`:** Verify it first:
     ```bash
     bash scripts/verify-upload-key.sh /path/to/upload.jks [alias]
     ```
   - **If the old `.jks` is lost:** Generate a fresh key + PEM certificate and request an upload key reset:
     ```bash
     npm run android:verify-key -- --generate ./keystore-out
     ```
     Upload `keystore-out/upload_certificate.pem` in **Google Play Console → App integrity → App signing → Request upload key reset** (usually approved within 48 hours).
3. **Build Signed `.aab` + `.apk`:**
   - **Local:**
     ```bash
     ANDROID_KEYSTORE_PATH=/path/to/upload.jks \
     ANDROID_KEYSTORE_PASSWORD=your-store-pass \
     ANDROID_KEY_ALIAS=upload \
     ANDROID_KEY_PASSWORD=your-key-pass \
     npm run build:aab
     ```
     *(Pass `EXPECTED_UPLOAD_SHA1=SKIP` after an upload key reset and `ANDROID_APP_ID=<your-play-package-id>` if different from `com.knowiq.app`.)*
   - **GitHub Actions:** Store `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` in **Repo Settings → Secrets → Actions**, then run **Actions → Build Signed KnowIQ Release AAB (Google Play)**.
4. See [`STORE_RELEASE_NOTES.md`](./STORE_RELEASE_NOTES.md) for the complete Play Console & App Store checklist.

### Honest Pre-Release Notes
- **Google Sign-In in Android WebView:** `src/firebase.ts` uses `signInWithPopup`, which works in web/PWA browsers but may be restricted inside packaged Android WebView unless paired with a native Google Sign-In Capacitor plugin. **Guest / offline mode works 100% smoothly in the APK without login.**
- **APK Size Optimization:** `public/assets/aistudio/A1_2710084b.mp4` (~22 MB) is copied into `dist/` during builds; removing or externally hosting unused large media shrinks Play Store downloads noticeably.

---

## Local Development & Commands

```bash
# Install dependencies
npm install

# Start local dev server (http://localhost:3000)
npm run dev

# Run all 78 unit & QA regression tests
npx vitest run src/

# Strict TypeScript type-check
npm run lint

# Build production web / offline PWA bundle
npm run build

# Build Capacitor APK web bundle (service worker disabled)
npm run build:apk-web

# Build full debug Android APK (Node 20+, Java 17, Android SDK)
npm run build:apk

# Verify a keystore SHA-1 or generate a new Play upload-key reset PEM
npm run android:verify-key -- /path/to/upload.jks [alias]
npm run android:verify-key -- --generate ./keystore-out

# Build signed Play Console release AAB + APK
npm run build:aab
```

---

## QA Testing & Verification Report

### Current Automated Suite Status (`78` tests across `2` files)
- **`src/engine/engine.test.ts`:** **19 / 19 passed** (Elo engine, daily parity, router, progression).
- **`src/engine/qa.test.ts`:** **51 / 59 passed** — *8 SSR `renderToStaticMarkup` tests currently fail with `ReferenceError: document is not defined` at `src/screens/WorldMapScreen.tsx:381` because a recent portal renders directly to `document.body` without a `typeof document !== 'undefined'` guard.*
- **Key Verified Suites (All Passing):**
  - 11 new real-life IQ puzzles & 7 core culture-fair IQ families across Levels `1–5`
  - Word-cap compliance (`≤ 9` words per prompt, `≤ 6` words per MCQ option), `3/4/5` option scaling, `≥ 70%` puzzle floor
  - Intelligence-adaptive Daily Blitz & anti-repetition randomization
  - Direct PNG share card generation, offline QR code, 3 editions, clean public invite/duel URLs, no `0 Tasks`
  - Android keystore `.gitignore` protection, `v1.0.6` versioning, `@capacitor/share@6` parity, and Play Console `.aab` workflow invariants
  - Top-bar stem-only Listen button discipline inside `SessionScreen.tsx`

---

## Monetization & Ad Revenue Guide

Copy `.env.example` to `.env` (never commit secrets). All `VITE_*` variables are **public client IDs**:

- **AdMob (Native Android APK):** `VITE_ADMOB_TEST_MODE`, `VITE_ADMOB_REWARDED_UNIT_ID`, `VITE_ADMOB_INTERSTITIAL_UNIT_ID`, `VITE_ADMOB_NATIVE_UNIT_ID`, `VITE_ADMOB_APP_OPEN_UNIT_ID`, `VITE_ADMOB_BANNER_UNIT_ID` (defaults to safe official Google Test IDs in development).
- **Web AdSense / H5 Games Ads:** `VITE_ADSENSE_CLIENT_ID`, `VITE_ADSENSE_NATIVE_SLOT_ID`, `VITE_ADS_DISABLED`.
- **Share Links (Optional):** `VITE_PUBLIC_APP_URL` (sets the public domain baked into invite/duel links and share-card QR codes when running on localhost or Capacitor).
- **Frequency Caps:** `VITE_AD_REWARDED_MAX_PER_DAY`, `VITE_AD_INTERSTITIAL_MIN_SESSIONS`, `VITE_AD_INTERSTITIAL_INTERVAL`, `VITE_AD_INTERSTITIAL_COOLDOWN_SEC`, `VITE_AD_INTERSTITIAL_MAX_PER_DAY`, `VITE_AD_APP_OPEN_COOLDOWN_HOURS`, `VITE_AD_APP_OPEN_MAX_PER_DAY`.
- **Child Safety (COPPA):** Learners under 13 automatically enter **Safe Explorer Mode** (zero commercial ads, Parent Gate on social/invite actions). Learners 13+ can switch between personalized and non-personalized ads anytime in **Me → Ad Privacy & Boosts**.
- **Pre-Release Checklist:** Verify `app-ads.txt` on your domain, test with Google Test Ad IDs, complete Play Console Data Safety & Families Policy declarations, and run `npx vitest run src/ && npm run lint && npm run build`.
