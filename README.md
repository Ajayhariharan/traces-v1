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
| `GOOGLE_SHEETS_SPREADSHEET_ID` | For Login | Spreadsheet ID from the Google Sheet URL |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | For Login | Service account email (must have Viewer access to the Sheet) |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | For Login | Service account private key kept on one line using `\n` escapes |
| `GOOGLE_SHEETS_RANGE` | Optional | Sheet tab & range (defaults to `Form responses 1!A:Z`) |
| `GOOGLE_SHEETS_GID`, `GOOGLE_SHEETS_WEBAPP_URL`, `GOOGLE_SHEETS_WEBAPP_SECRET`, `GOOGLE_SHEETS_API_KEY` | Optional | Reserved / unused by `vite-sheets-plugin.ts` currently |

> **Security note:** `.env.local` is ignored by `.gitignore`. Never commit `.env.local` or paste real keys/secrets into code, commits, or PRs.
>
> You can still run the site and browse all pages without `.env.local` — only the **Participant Login** lookup (`/api/lookup`) requires those variables.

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

- **Participant Login in production:** `/api/lookup` runs inside Vite's dev middleware (`vite-sheets-plugin.ts`). When deploying the static `dist/` build, wire `/api/lookup` to a serverless function or backend API using the same environment variables.
- **Private key formatting:** Keep `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` quoted on a single line with literal `\n` escapes; `vite-sheets-plugin.ts` converts `\n` back to real newlines automatically.
- **Port already in use:** Vite automatically falls back to `5174` (or the next available port) if `5173` is busy.
- **Before pushing changes:** Run `npm run build` to verify TypeScript and the Vite bundle succeed cleanly.
