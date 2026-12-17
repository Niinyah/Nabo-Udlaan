# Naboudlån

Lend and borrow things from your neighbours. Expo (SDK 58) + Expo Router + Supabase. Runs in Expo Go.

## Run it locally

Requirements: Node 20+, Docker Desktop, Xcode (iOS simulator) or Expo Go on a phone.

```bash
npm install
npm run db:start      # local Supabase in Docker (first run downloads images)
npm run db:reset      # apply migrations + seed the demo neighbourhood
npx expo start --ios
```

`.env.local` (app) and `.env.seed` (seed script) already point to the local stack. Copy `.env.example` if they are missing.

Demo login: **peter@example.com / naboudlaan**. The neighbours `mads@`, `sofie@`, `freja@`, `lars@` and `ida@example.com` use the same password. Log in as one of them to see the other side of a loan.

- Supabase Studio (browse data): http://127.0.0.1:54323
- Test inbox for sign-up e-mails: http://127.0.0.1:54324
- On a physical phone, replace `127.0.0.1` in `.env.local` with your Mac's LAN IP and restart Expo.
- iOS simulator location: *Features → Location → Custom* (55.6925, 12.5535 = Nørrebro).
- `npm run seed` resets only the demo accounts and their data (handy between demo takes).

## Deploy to a hosted Supabase project

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push                      # applies supabase/migrations
```

1. Put the project URL and **publishable** (anon) key in `.env.local` as `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_KEY`.
2. To load demo data, put the URL and **secret** (service role) key in `.env.seed` and run `npm run seed`. Never give the secret key an `EXPO_PUBLIC_` prefix: anything with that prefix is bundled into the app.
3. Hosted projects require e-mail confirmation by default. The app handles this and shows "Tjek din e-mail" after sign-up. You can turn it off under *Authentication → Providers → Email*.

After changing the schema, run `npm run db:types` to regenerate `src/lib/database.types.ts`.

## How a loan works

```
pending ─► approved ─► handed_out ─► returned
   │           │
   ├► declined ├► declined   (owner calls it off)
   └► cancelled└► cancelled  (borrower calls it off)
```

| Step | Who | In the app |
|---|---|---|
| Request dates | Borrower | "Anmod om lån" on an item. |
| Approve / decline | Owner | Anmodninger → Indgående |
| **Mark as handed out** | Owner | "Markér som udleveret" (from the day before pickup) |
| **Mark as returned** | Owner | "Markér som afleveret". Overdue loans turn red |
| Cancel | Borrower | While pending or approved |

The rules live in the database (`supabase/migrations`), not only in the UI:
- a trigger allows only the transitions above, and only for the right person
- `handed_out_at` / `returned_at` are set by the server
- only the status column can change

Row level security makes sure people only ever see their own requests.

## Project layout

```
app/                 Expo Router screens: (auth), (tabs), item/[id], item-new
src/services/        All data access (Supabase), the only layer that talks to the backend
src/hooks/           useItems, useRequests, … (refetch on local writes and when a screen is focused)
src/context/         Auth and location
src/components/      UI building blocks (RequestCard, LoanTimeline, RequestSheet, …)
src/lib/             Supabase client + generated database types
supabase/migrations  Schema, RLS, triggers, storage bucket
scripts/seed.mjs     Demo data (rerunnable)
```

## Not done yet

- Push notifications when the app is closed (needs `expo-notifications`, a development build and an Edge Function or database webhook).
- Editing items and profiles, password reset, chat between neighbours, ratings.
