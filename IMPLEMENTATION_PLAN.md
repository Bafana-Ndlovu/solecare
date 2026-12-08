# SoleCare – IMPLEMENTATION_PLAN.md (build plan)

Source of truth: `docs/PRD.md` (v0.5). If this file and the PRD disagree, the PRD wins and this file is updated.

## 1. Locked versions

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20 LTS | `node -v` |
| Expo SDK | 58.0.23 | From `npx create-expo-app` on 8 Nov 2026 |
| React Native | 0.88.1 | |
| Expo Router | Bundled with the SDK | |
| NativeWind | 4.2.7 (Tailwind 3.4) | |
| @supabase/supabase-js | 2.119.0 | |
| Supabase CLI | Latest via `npx supabase` | |
| Jest | Bundled `jest-expo` preset | |

## 2. One-time setup (Bafana)

1. **Folder:** create `C:\Users\<you>\solecare`, add it in the Claude desktop app ("Add folder").
2. **GitHub:** create an empty private repo `solecare`. Later: `git init`, `git remote add origin …`.
3. **Supabase project:**
   1. supabase.com → New project → name `solecare`, region closest to South Africa (record it — the Privacy Notice must name the country).
   2. Save the database password in a password manager.
   3. Project Settings → API: copy **Project URL** and **anon / publishable key** into `.env` (never paste the service role key into chat or Git).
   4. Authentication → Providers → Email: enable, "Confirm email" ON.
   5. Authentication → URL configuration: add redirect URL `solecare://reset-password` (deep link for S4 step 2).
   6. Authentication → Rate limits / password: minimum length 8.
4. **Phone:** install Expo Go from the Play Store.

## 3. Repo layout (PRD 11.6)

```
solecare/
  app/                 # Expo Router screens S1–S11
    (auth)/            # S1 welcome, S2 sign-up, S3 log-in, S4 forgot-password
    reset-password.tsx # S4 step 2 (deep link)
    (tabs)/            # S5 orders, S8 profile, S9 jobs
    book.tsx           # S6
    order/[id].tsx     # S7
    job/[id]/index.tsx # S10
    job/[id]/capture.tsx # S11
  components/          # ui (Button, Field, Header, Dialog, Sheet…), chips, cards, modals (M1–M6), brand, SuburbPicker
  hooks/               # auth, network (offline), toast
  lib/                 # supabase, rules (BR1–BR14), format, validation, errors, photo (BR6), local (drafts), types
  supabase/
    migrations/        # 0001 schema, 0002 rules/triggers, 0003 RPCs, 0004 RLS, 0005 storage, 0006 cron
    functions/         # delete-account (BR17), cleanup-photos (BR15)
    seed/              # seed.ts + sample photos (test password comes from .env SEED_PASSWORD)
    tests/             # SQL rule tests for a local Postgres
  tests/               # Jest: rules.test.ts (BR rules) + screens/ (screen tests)
  docs/PRD.md
  docs/designs/        # Stitch screen designs S1–S11, M1–M6
  IMPLEMENTATION_PLAN.md
  .env.example
```

## 4. Build phases

Each phase ends with a demo on Bafana's phone and the checklist items ticked. Don't start the next phase until the current one passes.

| Phase | What gets built | Done when | Target |
|---|---|---|---|
| 0 | Repo, folder, Supabase project, `.env`, this file | App boots in Expo Go showing "SoleCare" | 13 Nov 2026 |
| 1 | **Backend:** all tables (PRD 10), enums, triggers (Tags, totals, notifications, slot limit, BR6/BR14 cancels, status guard BR8), RLS (11.4), storage bucket + policies, cron (BR9, BR15, BR17, notifications), seed script; `lib/` helpers + Jest tests for BR1, BR2, BR4, BR5, BR6, BR8, BR9, BR14 | Migrations apply cleanly; seed loads; Jest green; RLS spot-checks in 6.2 pass | 4 Dec 2026 |
| 2 | **App shell + accounts:** Expo + NativeWind + theme tokens (PRD 9.1), shared components, S1–S4, S8, M1, offline banner, session (30 days), role routing | US1, US2, US11 tests pass | 18 Dec 2026 |
| 3 | **Customer:** S5, S6, S7, M2, M3, M4, M6, EFT details, Late chip, unread red dots | US3, US6, US7, US9, US10 tests pass | 22 Jan 2027 |
| 4 | **Runner:** S9, S10, S11 (camera, resize/compress/strip GPS, upload, offline retry), M5, missed pickup, nothing-collected | US4, US5, US8 tests pass | 5 Feb 2027 |
| 5 | **Polish + APK:** accessibility pass (9.4), speed checks (12.1), EAS build, demo script (11.7) | Every T- test passed; APK installs | 12 Feb 2027 (M4) |
| 6 | **Test + demo** | Demo script presented | 26 Feb 2027 (M5) |

## 5. Rules for building (for any AI or human working on this repo)

1. Every business rule lives in the **database** (trigger, constraint or RLS). The app may also check it for nicer messages, but never only in the app.
2. Prices, fees, Tags, totals, order numbers and timestamps are set by the database, never sent from the phone.
3. Exact UI text comes from the PRD. Don't reword messages.
4. Only sample data from PRD 8.4. No invented people, suburbs, slots or prices.
5. Colours, sizes and radii only from the theme tokens (PRD 9.1).
6. One migration file per change; never edit an applied migration.
7. Secrets: only `EXPO_PUBLIC_*` values in the app. The service role key is used only by `supabase/seed` and never committed.
8. Commit after each working step with a clear message.

## 6. Test checklist

Tick each on a real Android phone (two phones or two logins for Customer + Runner). Date and initial each tick.

### 6.1 Automated (Jest) — Phase 1

- [x] BR1 Tier prices
- [x] BR2 Delivery fee (R35; R0 at ≥ R300; R0 when subtotal R0)
- [x] BR4 Slot rules (Mon–Sat, 3 slots, 12 h–7 days, ClosedDate, 8 per slot excluding Cancelled)
- [x] BR5 Cancel window (Booked, ≥ 2 h before slot)
- [x] BR6 Recalculate on Not collected; nothing-collected → Cancelled R0
- [x] BR8 Allowed status changes only
- [x] BR9 Late after 3 working days (skips Sundays and ClosedDates)
- [x] BR14 1st miss stays Booked; 2nd miss → Cancelled

### 6.1b Automated (Jest screen tests + lint) — rework

- [x] S3 Log in: button state, wrong password, lock-out, unverified email, success
- [x] S2 Sign up: field errors, 18+ and Privacy Notice checkboxes, +27 phone, duplicate email
- [x] S5 My orders: empty state, order list, 3-active-orders limit, error state
- [x] M4 Rate service, M5 Confirm delivery
- [x] S6 Book pickup: button state, price summary, too soon / full / Sunday closed, booking, SLOT_FULL while booking
- [x] S7 Order details: timeline, photo placeholder and photos, cancel (BR5), rating, error state
- [x] `npm run lint` clean
- [x] SQL rule tests pass on local PostgreSQL 16 (migrations 0001–0004)

### 6.2 Database / security spot-checks — Phase 1

- [ ] Customer A cannot read Customer B's Orders, Pairs or photos
- [ ] Runner cannot read Orders not assigned to them
- [ ] Customer cannot read a Runner's phone until Out for delivery
- [ ] Nobody can read another user's email
- [ ] Customer cannot change price, status (except cancel) or role
- [ ] 9th Order in a slot is refused (app and dashboard)
- [ ] Account deletion anonymises Orders (BR17), deletes photos/reports/ratings
- [ ] Photo bucket is private

### 6.3 Manual (T- criteria)

Ticked items were tested on 7 Dec 2026 on an Android phone (Expo Go) against the real Supabase project: full journey Lindiwe books → Sizwe photographs and collects → admin moves to cleaning / ready → Sizwe delivers (cash) → Lindiwe sees photos, rates and reports.

**US1 Sign up:** [ ] T-US1-1 [ ] T-US1-2 [ ] T-US1-3 [ ] T-US1-4
**US2 Log in / reset:** [ ] T-US2-1 [ ] T-US2-2 [ ] T-US2-3 [ ] T-US2-4 [ ] T-US2-5 [ ] T-US2-6
**US3 Book:** [x] T-US3-1 [ ] T-US3-2 [x] T-US3-3 [x] T-US3-4 [ ] T-US3-5
**US4 Runner jobs:** [x] T-US4-1 [x] T-US4-2 [ ] T-US4-3 [ ] T-US4-4
**US5 Photograph:** [x] T-US5-1 [ ] T-US5-2 [ ] T-US5-3 [ ] T-US5-4 [ ] T-US5-5 [ ] T-US5-6
**US6 Photo record:** [x] T-US6-1 [ ] T-US6-2 [ ] T-US6-3 [ ] T-US6-4
**US7 Track:** [x] T-US7-1 [x] T-US7-2 [ ] T-US7-3 [ ] T-US7-4 [ ] T-US7-5
**US8 Deliver:** [x] T-US8-1 [x] T-US8-2 [x] T-US8-3
**US9 Report:** [x] T-US9-1 [ ] T-US9-2 [ ] T-US9-3
**US10 Rate:** [x] T-US10-1 [ ] T-US10-2 [ ] T-US10-3
**US11 Profile:** [ ] T-US11-1 [ ] T-US11-2 [ ] T-US11-3 [ ] T-US11-4 [ ] T-US11-5 [ ] T-US11-6

### 6.4 Edge cases (PRD 6.2)

- [ ] Missed pickup 1st / 2nd
- [ ] Nothing collected
- [ ] Admin reschedule into full slot refused
- [ ] Last slot race
- [ ] Upload fails mid-way, retry works
- [ ] Delete blocked by active Order / Open Report
- [ ] Session expiry keeps booking draft
- [ ] Late cancel refused
- [ ] Suburb switched off after booking
- [ ] Expired reset link

### 6.5 Quality (PRD 12.1, 9.4)

- [ ] Every screen shows content or placeholders within 3 s on mobile data
- [ ] Photo upload < 10 s on mobile data; each photo < 300 KB, ≤ 1080 px, no GPS
- [ ] All tap targets ≥ 44 × 44 px; screen reader labels on icon buttons and photos
- [ ] Works on Android 10+, 360 px wide

## 7. Progress log

| Date | Phase | What was done | Commit |
|---|---|---|---|
| 8 Nov 2026 | 0 | PRD v0.5, Stitch screens reviewed, IMPLEMENTATION_PLAN.md created | — |
| 8 Nov 2026 | 1–4 | Built in one go at Bafana's request: full backend (6 migrations, 2 Edge Functions, seed) and all screens S1–S11, M1–M6. Jest 27/27 pass, SQL rule tests pass, TypeScript clean, Android bundle builds. Not yet run against a real Supabase project or on a phone. | — |
| 7 Dec 2026 | Rework | Build feedback (59/100): renamed MASTER.md → IMPLEMENTATION_PLAN.md; added ESLint + `npm run lint` and fixed all lint errors; added 18 screen tests (Jest 45/45); added docs/designs/. Each fix is its own commit. Still to do: real Supabase project, phone tests 6.2–6.5, Loom. | see git log |
| 7 Dec 2026 | Rework | Supabase project set up: migrations 0001–0007, Vault secrets, Edge Functions deployed, Auth settings, seed loaded. App runs on phone in Expo Go and shows Order #1001. | see git log |