# Yıldızlar Şehri

A cozy pixel-art town for alinur and nailee. Built with React, TypeScript, Vite, Tailwind CSS and Canvas. The interface is in English.

## Run locally

Install Node.js 22 or newer, then run these commands in the project folder.

```sh
npm install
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

The town can run in local preview without a Supabase connection. Shared online activities require a configured Supabase project. The frontend reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` during the build. For local development, the variable names are listed in `.env.example`.

Database definitions are in `supabase/schema.sql`. The app also uses the `cafe-audio` Storage bucket for café tracks. Shared activity updates use Supabase Realtime.

Private player access and live multiplayer have not been verified against a deployed project. Do not treat a successful build as verification of private access. Use sample content until the connected application has been reviewed and tested.

## Publish on GitHub Pages

1. Create a GitHub repository for the project and upload the project source files, including the `.github` directory.
2. Use `main` as the deployment branch. The workflow is in `.github/workflows/deploy.yml`.
3. In the repository, open Settings → Pages and choose GitHub Actions as the source.
4. For a connected build, add the two Supabase project variables named above under Settings → Secrets and variables → Actions → Variables.
5. Open Actions and check the deployment run. The deployment summary provides the Pages URL.

The workflow also supports a manual run from the Actions tab. Without connection variables, the published town uses local preview.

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
- `supabase/schema.sql` contains the database definitions.
