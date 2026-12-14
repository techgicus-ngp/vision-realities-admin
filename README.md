# Vision Realty Group (React)

React + Vite admin app for **Vision Realty Group**: plot layout dashboard and gallery.

## Quick start

```bash
npm install
cp .env.example .env        # only if you have no .env yet; fill in the Firebase values
npm run dev                 # http://localhost:5173
npm run build               # production build -> dist/
firebase use --add          # once: pick the Firebase project
npm run deploy              # build + firebase deploy --only hosting
```

`firebase.json` deploys to the hosting site `vision-reality-group`. Create that site first (`firebase hosting:sites:create vision-reality-group`) or put your own site name there.

## Environment (`.env`)

`.env.example` lists every variable. `src/config/env.js` is the only file that reads `import.meta.env`.

| Variable | Purpose |
|---|---|
| `VITE_FIREBASE_*` | Firebase web-app config |
| `VITE_APP_NAME` | App name shown in the browser tab and header |
| `VITE_COMPANY_NAME` | Company name used in logo alt text and the footer |
| `VITE_SESSION_KEY` | localStorage key for the signed-in session |
| `VITE_COLLECTION_USERS` | Firestore collection for user accounts (default `vrg_user`) |
| `VITE_COLLECTION_MAPS` | Firestore collection for layout maps (default `maps`) |
| `VITE_COLLECTION_GALLERY` | Gallery sub-collection under each map (default `gallery`) |
| `VITE_DEFAULT_MAP_ID` | Map opened first on the Layout Dashboard |
| `VITE_ALLOWED_MAP_IDS` | Maps listed in "Select Map" (empty = all maps) |
| `VITE_SEED_*` | Optional first-run creation of admin / guest users (off by default) |

Restart the dev server after editing `.env`.

## First run

If the users collection is empty, the login page offers **Create the first admin**. There is no registration or user management screen; add or change other accounts in the Firebase console. If login shows "Firestore refused access", allow the users collection, `maps` and `gallery` in your Firestore rules.

## Folder structure

```
src/
├─ config/        env.js · firebase.js · constants.js
├─ context/       AuthContext · ToastContext
├─ routes/        AppRoutes (lazy-loaded pages) · guards
├─ services/      authService · mapService · galleryService
├─ models/        user · plot
├─ utils/         format · plot
├─ hooks/         useSubscription · useDebouncedValue · useMediaQuery
├─ components/    brand/ (PlotField art) · ui/ · layout/
├─ features/      auth · overview · account · plots · gallery
└─ styles/        global.css · plots.css
```

## Colours

Brand tokens are at the top of `src/styles/global.css`: navy `#34447a` (sampled from the logo), deep navy `#141c3a`, brass `#b8923f`. Fonts are Sora (headings) and Figtree (text).

## Security notes

Users are rows in the users collection with **plain-text passwords**, checked by the client. Anyone who can read that collection can read every password, and the `VITE_*` values are public in the browser bundle. Moving to Firebase Authentication plus Firestore security rules is the proper fix; it needs a data migration.
