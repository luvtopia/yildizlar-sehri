# Yıldızlar Şehri

A cozy pixel-art town for alinur and nailee. Built with React, TypeScript, Vite, Tailwind CSS and Canvas. The interface is in English.

## Run locally

Install Node.js 22 or newer, then run these commands in the project folder.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. Walk with WASD or the arrow keys. Press E or Enter at a location to interact. Touch controls appear on mobile.

To check the production build:

```sh
npm run build
npm run preview
```

The static output is in `dist/`. Vite uses relative asset paths for GitHub Pages.

## Supabase connection

The town runs in local preview when Supabase variables are absent. Local preview saves activity data in browser storage (audio files use IndexedDB); it does not synchronize with another browser or device. Shared online activities require a reachable Supabase project and the frontend reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` at build time. Copy `.env.example` to `.env.local` and fill in the project URL and public anon key for local online testing. Never put a `service_role` key in frontend variables.

Run `supabase/schema.sql` once in the Supabase SQL Editor. It defines the activity tables, policies, login RPC, private `cafe-audio` bucket, and Realtime publication membership. It does not seed demo player passwords. Add/update each player's bcrypt hash directly in the SQL Editor using `extensions.crypt('YOUR_PASSWORD', extensions.gen_salt('bf'))`; never commit real passwords to this repository. When the deployed app is connected, login checks the password through the `login_player` RPC. Log out and back in to test a password change because an existing browser session stays signed in. The policies allow public reads and permit writes only for the two listed player names, except deletion policies currently allow anyone with the anon key to delete activity records or café audio. Do not store private data in these tables.

The town presence channel broadcasts movement, emotes, and speech; activity table changes synchronize garden, chat, letters, library notes, scores, discoveries, outfit settings, and café track metadata. Arcade multiplayer uses a game-specific broadcast channel. Only one active client per player name is supported: clients identifying as the same player are filtered as self and will not see each other. A successful build or local preview does not verify connectivity, policies, Storage, or Realtime against your live Supabase project.

When a browser loses connectivity, the client keeps the last known partner position, shows the reconnecting state, and retries the Realtime channel with increasing delays. It also retries immediately after the browser reconnects or becomes active again. Movement broadcasts run every 50 ms while the channel is healthy.

## Publish on GitHub Pages

1. Push the project source files, including the `.github` directory, to the `main` branch.
2. Use `main` as the deployment branch. The workflow is in `.github/workflows/deploy.yml`.
3. In the repository, open Settings → Pages and choose GitHub Actions as the source.
4. For a connected build, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under Settings → Secrets and variables → Actions → Variables. The anon key is public by design; RLS must enforce access.
5. Open Actions and check the deployment run. The deployment summary provides the Pages URL.

The workflow also supports a manual run from the Actions tab. It uses `npm ci`, builds the app with those variables, and publishes `dist/`. Without connection variables, the published town uses local preview. Vite's relative `base: './'` keeps assets working on project Pages URLs.

## Write the Wish Tower letters later

Edit `src/data/wishLetters.ts`. It contains twelve entries with a month, year, title and body. Replace the placeholder body text with your own letters. Keep the month and year fields aligned with the intended release dates.

The current release year is 2027, with each letter opening on the first day of its month at midnight in Turkey. Change `wishLetterYear` to move the schedule to another year. Changes appear after rebuilding and redeploying.

These letters are bundled with the frontend, so their calendar display schedule does not make their text private. Keep private letters out of the public source and build.

## Project guide

- `src/engine/` contains the map and pixel-art renderer.
- `src/components/` contains the HUD, locations and games.
- `src/data/questions.ts` contains the question bank.
- `src/data/wishLetters.ts` contains the scheduled letters.
- `src/lib/supabase.ts` contains the data connection and local fallback.
- `supabase/schema.sql` contains the database and Storage setup used by the app.
