# TRACES’27 — Festival Website (`traces-v1`)

Official web experience for **TRACES’27** (Thiagarajar College of Engineering, Madurai · Shristhi Cultural Association), built with **React 19**, **Vite 6**, **TypeScript**, **Tailwind CSS v4**, **Three.js / React Three Fiber**, **GSAP**, and **Lenis**.

---

## Prerequisites

- **Node.js** 18+ (LTS 20+ recommended)
- **npm** (bundled with Node.js)
- **Git**

---

## Getting Started (For Collaborators)

### 1. Clone the repository

```bash
git clone https://github.com/Ajayhariharan/traces-v1.git
cd traces-v1
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local`:

- **macOS / Linux / Git Bash:**
  ```bash
  cp .env.example .env.local
  ```
- **Windows PowerShell:**
  ```powershell
  Copy-Item .env.example .env.local
  ```

Then fill in the values in `.env.local` (ask the project maintainer for the real Google Sheets / service account credentials):

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | Registration import | Spreadsheet ID from the Google Sheet URL |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Registration import | Service account email (must have Viewer access to the Sheet) |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | Registration import | Service account private key kept on one line using `\n` escapes |
| `GOOGLE_SHEETS_RANGE` | Optional | Sheet tab & range (defaults to `Form responses 1!A:Z`) |
| `GOOGLE_SHEETS_GID`, `GOOGLE_SHEETS_WEBAPP_URL`, `GOOGLE_SHEETS_WEBAPP_SECRET`, `GOOGLE_SHEETS_API_KEY` | Optional | Reserved / unused by `vite-sheets-plugin.ts` currently |

> **Security note:** `.env.local` is ignored by `.gitignore`. Never commit `.env.local` or paste real keys/secrets into code, commits, or PRs.
>
> Participant login uses the Supabase participant ID and DOB. Google credentials are needed for registration imports and teammate verification.

### 4. Run the development server

```bash
npm run dev
```

Open the local URL printed by Vite (default: **http://localhost:5173/**; if port `5173` is already in use, Vite automatically picks the next free port such as `5174`).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server with HMR and `/api/lookup` middleware |
| `npm run typecheck` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run build` | Type-checks and builds the production bundle into `dist/` |
| `npm run preview` | Serves the production build in `dist/` locally |

---

## Project Structure

```text
├── public/
│   ├── brand/          # TRACES logos (tr.png, ces.png, traces-triangle.png, traces-logo.png, traces-logo-bg.gif, TCE/Shristhi logos)
│   ├── coordinators/   # Coordinator portrait images
│   └── rulebooks/      # Event rulebook PDFs
├── src/
│   ├── components/     # Navbar, Sidebar, Marquee, Countdown, TracesLogoAssembly, CustomCursor, FluidThemeOverlay, modals & help desk
│   ├── config/         # Brand, site URLs/dates/categories, pricing, accommodation config
│   ├── data/           # Events, schedule, team, FAQs, announcements, visit info
│   ├── pages/          # Home (intro logo, hero, countdown), Dashboard, SectionPages
│   ├── scenes/         # Three.js / R3F 3D scene components
│   ├── types/          # Navigation & route types
│   ├── App.tsx         # Root app state, routing, theme, header/sidebar/overlays
│   └── index.css       # Tailwind v4 theme variables, dark/light overrides, animations, cursor & marquee styles
├── vite-sheets-plugin.ts  # Dev-server /api/lookup middleware backed by Google Sheets
├── vite.config.ts         # Vite configuration (aliases, plugins, port 5173)
└── .env.example           # Environment variable template
```

---

## Notes & Troubleshooting

### Automatic registration import

Deploy the repo including `netlify/functions` and the shared modules under `netlify/`. The published Netlify function `import-participants` runs every five minutes. Vite also imports on server start and every five minutes while running. Point development credentials at a test project if you want to isolate local imports.

Set the Google credentials listed above, the Supabase URL, the public anon key and the server-only `TRACES_IMPORT_TOKEN` in the Netlify Functions environment. Keep the import token outside the browser bundle. The importer can add new IDs only.

Production requires the `traces-api` Edge Function, including its shared college module, and the database migrations under `supabase/migrations`. For local work against the protected project set `VITE_ENABLE_BACKEND_SECURITY=true`. Provision the Admin, Faculty, Coordinator and Importer bcrypt hashes in `private.traces_credentials` separately. The Importer credential must match the Netlify Functions token. Do not commit plaintext credentials or put them in VITE variables. Revoke outstanding staff sessions when rotating credentials.

A missing ID at sign-in triggers an immediate import for a matching sheet ID and DOB. The website verifies the saved Supabase row before signing in. Only new IDs are inserted. A sheet edit or deletion never updates or deletes an existing participant. Review skipped registrations for missing or invalid dates, missing names and duplicate IDs. The function logs aggregate counts only.

### Troubleshooting

- **Private key formatting:** Keep `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` quoted on a single line with literal `\n` escapes; `vite-sheets-plugin.ts` converts `\n` back to real newlines automatically.
- **Port already in use:** Vite automatically falls back to `5174` (or the next available port) if `5173` is busy.
- **Before pushing changes:** Run `npm run build` to verify TypeScript and the Vite bundle succeed cleanly.
