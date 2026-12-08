# SoleCare

[![CI](https://github.com/Bafana-Ndlovu/solecare/actions/workflows/ci.yml/badge.svg)](https://github.com/Bafana-Ndlovu/solecare/actions/workflows/ci.yml)

Doorstep sneaker cleaning for your community. Android app (Expo + React Native) with a Supabase backend.
The full spec is in [`docs/PRD.md`](docs/PRD.md) (v0.5); the build plan and test checklist are in [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

**Live web demo:** https://solecare-three.vercel.app (test accounts in section 1.3; the password is shared with markers in the submission message)  
**Demo video (Loom):** https://www.loom.com/share/d593835f7cd643d2bd75e574aca93a26  
**Privacy Notice:** https://solecare-three.vercel.app/privacy.html ([`public/privacy.html`](public/privacy.html))  
**Screen designs (Stitch):** [`docs/designs/`](docs/designs/)

### Screenshots

Taken on an Android phone (Expo Go) against the real Supabase project during testing on 7 Dec 2026.

| My orders (S5) | Book pickup (S6) | Tracking (S7) |
|---|---|---|
| <img src="docs/screenshots/01-my-orders.jpg" width="220" alt="My orders with Booked and Delivered orders"> | <img src="docs/screenshots/02-book-pickup.jpg" width="220" alt="Book pickup with slots and the price summary"> | <img src="docs/screenshots/03-order-timeline.jpg" width="220" alt="Order timeline from Booked to Delivered"> |

| Runner pickup (S10) | Confirm delivery (M5) | Paid, rate and report (S7) |
|---|---|---|
| <img src="docs/screenshots/04-runner-pickup.jpg" width="220" alt="Runner job with both pairs photographed"> | <img src="docs/screenshots/05-confirm-delivery.jpg" width="220" alt="Confirm delivery sheet with amount due"> | <img src="docs/screenshots/06-paid-rate-report.jpg" width="220" alt="Total paid in cash with Rate and Report buttons"> |

The grey gear button in the corner is Expo Go's developer menu, not part of the app.

| Layer | What |
|---|---|
| App | Expo SDK 58, React Native 0.88, Expo Router, NativeWind 4, TypeScript |
| Backend | Supabase: Postgres + Row-Level Security, Auth (email + password), Storage (`pair-photos`, private), Edge Functions, pg_cron |
| Tests | Jest: 27 rule tests + 29 screen tests in [`tests/screens/`](tests/screens/) (React Native Testing Library), ESLint, SQL rule tests (`supabase/tests/rules_test.sql`) |

## 1. One-time setup

### 1.1 Install

```bash
npm install
cp .env.example .env      # then fill in the values (see 1.2)
```

### 1.2 Supabase project

1. Create a project at supabase.com (region closest to South Africa).
2. **Project Settings → API**: copy the Project URL and anon key into `.env` as `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Copy the **service role** key into `SUPABASE_SERVICE_ROLE_KEY` (secret, only used by the seed script). Choose a test password for `SEED_PASSWORD`.
3. **Database → Extensions**: enable `pg_cron` and `pg_net`.
4. **Run the migrations** — either:
   - **Easiest:** open **SQL Editor**, then paste and run each file in `supabase/migrations/` **in order** (0001 → 0007); or
   - **CLI:** `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`.
5. **Store the two secrets the photo-cleanup job needs** (SQL Editor, never commit these):
   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
   select vault.create_secret('<service role key>', 'service_role_key');
   ```
6. **Deploy the Edge Functions:**
   ```bash
   npx supabase functions deploy delete-account
   npx supabase functions deploy cleanup-photos --no-verify-jwt
   ```
7. **Authentication settings:**
   - Providers → Email: enabled, **Confirm email ON**, minimum password length 8.
   - URL Configuration → Redirect URLs: add `solecare://**` and, for Expo Go testing, `exp://**`.
8. **Seed the sample data** (fresh project only): `npm run seed`

### 1.3 Run the app

```bash
npx expo start
```

Scan the QR code with **Expo Go** on your Android phone (same Wi-Fi as your computer).

Test logins (password = your `SEED_PASSWORD`):

| Role | Email |
|---|---|
| Customer | lindiwe.zulu@example.com |
| Customer (no orders, for empty states) | pieter.vanwyk@example.com |
| Runner | sizwe.dlamini@example.com |

## 2. Admin work (Supabase dashboard, PRD 2.5)

| Task | Where |
|---|---|
| Assign a Runner | Table Editor → `orders` → set `runner_id` to the Runner's profile id |
| Move an Order to Cleaning / Ready for delivery | `orders.status` → `cleaning`, then `ready_for_delivery` (other jumps are refused) |
| Reschedule a missed pickup (BR14) | `orders.pickup_date` / `pickup_slot` while Booked (full slots, Sundays and closed dates are refused) |
| Create a Runner | Authentication → Add user (email + password, auto-confirm). Then Table Editor → `profiles` → insert a row with that user's `id`, `full_name`, `phone` (+27…), `role = runner`, `is_18_or_older = true` |
| Close a date (public holiday) | `closed_dates` → insert `closed_on` |
| Add/switch off a suburb | `suburbs` (`is_active`) |
| EFT bank details (BR18) | `payment_settings` (one row) |
| Review a report (BR11, BR16) | `reports` → set `status` to `resolved` or `dismissed`, fill `resolution_note`, `compensation_amount` |

Every rule (prices, slot limit, status steps, totals) is enforced by the database, so the dashboard can't break them either.

## 3. Tests

```bash
npm test            # Jest: rule tests (tests/rules.test.ts) + screen tests (tests/screens/)
npm run lint        # ESLint (Expo config)
npm run typecheck   # TypeScript
```

Database rule tests run on a plain local PostgreSQL 15+ (not your Supabase project):

```bash
createdb solecare_test
psql -d solecare_test -f supabase/tests/_local_stub.sql
for f in supabase/migrations/2026110800000{1,2,3,4}_*.sql supabase/migrations/20261207000007_*.sql; do psql -d solecare_test -v ON_ERROR_STOP=1 -f "$f"; done
psql -d solecare_test -v ON_ERROR_STOP=1 -f supabase/tests/rules_test.sql   # ends with: ALL DATABASE TESTS PASSED
```

Screen tests (`tests/screens/`) render real screens with a fake Supabase client and check what the user sees:
S3 Log in (wrong password, lock-out, unverified email, success), S2 Sign up (field errors, 18+ and Privacy Notice
checkboxes, +27 phone, duplicate email), S5 My orders (empty, list, 3-active-orders limit, error state),
M4 Rate service and M5 Confirm delivery, S6 Book pickup (button state, price summary, too soon / full / closed slots,
booking, slot filled while booking) and S7 Order details (timeline, photos, cancel, rating, error state).

Manual tests: the checklist in `IMPLEMENTATION_PLAN.md` section 6.

### Continuous integration

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs `npm run lint`, `npm run typecheck` and `npm test`
(rule tests and screen tests) on every push and pull request.

### How changes are made

From 8 Dec 2026 every change goes on its own branch and is merged through a pull request once CI passes:

```bash
git checkout -b fix/short-name     # 1. new branch from main
# ...change code, then:
npm run lint && npm run typecheck && npm test
git push -u origin fix/short-name  # 2. push, then open a pull request on GitHub
# 3. CI runs on the pull request; merge when it is green, then: git checkout main && git pull
```

## 4. Web version on Vercel

The same app is exported as a web app (`npx expo export --platform web`, single-page output in `dist/`).
[`vercel.json`](vercel.json) tells Vercel how to build it. One-time setup:

1. Vercel → **Add New → Project** → import `Bafana-Ndlovu/solecare`. Framework preset: **Other** (the settings come from `vercel.json`).
2. **Environment Variables**: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (the public anon key only, never the service role key) and `EXPO_PUBLIC_PRIVACY_URL`.
3. Deploy. Every merge to `main` deploys again, and every pull request gets its own preview link.
4. Supabase → Authentication → URL Configuration: add `https://<your-vercel-domain>/**` to **Redirect URLs** so password-reset links open the web app.

The web version is for trying the app quickly. The runner's camera screen is built for a phone, so photos are best taken in the Android app.

## 5. Build an APK (Phase 5)

```bash
npx eas-cli@latest build --platform android --profile preview
```

## 6. How it fits together

- **Reading** data: the app reads tables directly; Row-Level Security decides who sees which rows (`supabase/migrations/…_security.sql`).
- **Changing** data: the app calls database functions (`book_order`, `cancel_order`, `runner_save_pair`, `runner_finish_pickup`, …) in `…_rpc.sql`. They check who is calling and apply the business rules. Errors come back as codes (e.g. `SLOT_FULL`) that `lib/errors.ts` turns into the exact PRD messages.
- **Photos**: taken with `expo-camera`, resized to ≤1080 px and compressed under 300 KB by `lib/photo.ts` (re-encoding drops GPS/EXIF), uploaded to `pair-photos/<order>/<pair>/<type>.jpg`.
- **Scheduled jobs** (`…_cron.sql`): Late flag hourly (BR9), purge old notifications and 5-year-old anonymised orders daily (BR17), delete 90-day-old photos daily via the `cleanup-photos` Edge Function (BR15).
- **Account deletion**: the `delete-account` Edge Function removes photos from Storage, anonymises Orders (BR17) and deletes the login.

## 7. Known limits (v1)

- Street address suggestions (Sign up, Profile) come from [Photon](https://photon.komoot.io), a free OpenStreetMap search run by komoot (Germany). What the user types in the street field is sent there, so the Privacy Notice names it. No API key is needed, but the public service is for light use only. The suburb is filled in only when OpenStreetMap uses a SoleCare suburb name (e.g. Berea); otherwise the user picks it.
- The 5-wrong-passwords lock is per email, so someone who knows an email could lock it for 15 minutes.
- "Stay logged in 30 days" is enforced on the phone.
- Sample photos in `supabase/seed/photos` are placeholders; replace them with photos you have the right to use before the pilot.
