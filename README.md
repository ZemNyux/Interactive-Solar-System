# ZemNyux · GitHub Web

<p align="center">
  <img src="docs/preview.svg" width="100%" alt="ZemNyux GitHub Web preview" />
</p>

<p align="center">
  <a href="https://interactive-solar-system-demo.vercel.app/"><b>🌐 Live demo on Vercel</b></a>
</p>

Interactive "spider web" of the [ZemNyux](https://github.com/ZemNyux) GitHub profile.
Instead of a solar system, the center of the universe is now the profile itself:
every node of the web is a real public repository, grouped into glowing language
branches (C#, JavaScript, HTML, CSS, C++, Python, C, TypeScript, Other).

Built with HTML5 Canvas + React 18 + TypeScript + Vite. Custom force-directed
physics runs at 60 fps — no external graph libraries.

## Features

- Force-directed web of all public repositories, hanging on language branch hubs
- **Google Maps-style scroll zoom** — mouse wheel zooms toward cursor position with smooth inertia
- Pinch-to-zoom on touch devices, pan by dragging the background
- Drag any node — the web stretches and bounces back organically
- Click a node: smooth fly-to camera + info panel (description, language, stars, created date)
- Double-click a repo node: opens the GitHub repository in a new tab
- Live search highlight, language branch filter chips
- **Particle system** — 600+ ambient particles spawning around hubs and center with fade-out effects
- **Energy flow particles** — glowing dots traveling along links between nodes
- Starry background with parallax, twinkling stars, nebula clouds with depth-based parallax
- **Orbital rings** — multiple rotating dashed ellipses around hub and center nodes (realistic orbit feel)
- **Realistic sphere shading** — specular highlights + gradient shading on every node for 3D look
- Pulsing selection rings, hover glow effects, animated link gradients
- Pause / resume physics, zoom buttons, reset view
- Keyboard: `Space` — pause, `+` / `-` — zoom, `0` — reset, `Esc` — deselect
- **Gravitational pull** — gentle gravity toward center for orbital-like node behavior
- Responsive layout for phones

## New (v2)

- **Auto-sync with GitHub API** — fetches real-time repo data on load, caches in localStorage
- **Schema validation** — all repo data validated before rendering
- **ESLint + TypeScript linting** — code quality checks via `npm run lint`
- **CI/CD pipeline** — automated typecheck, lint, and build on every PR/push (GitHub Actions)
- **Configurable settings** — centralized app config in `src/config/settings.ts`
- **Loading indicator** — shows sync status, errors, and last update time

## Project Structure

```
├── .github/workflows/ci.yml    # GitHub Actions CI pipeline
├── src/
│   ├── App.tsx                 # Main component (canvas rendering + UI)
│   ├── main.tsx                # Entry point
│   ├── index.css               # Global styles
│   ├── config/
│   │   └── settings.ts         # Centralized app configuration
│   ├── data/
│   │   └── repos.ts            # Fallback repo data + exports
│   ├── services/
│   │   └── github.ts           # GitHub API fetcher with caching
│   ├── hooks/
│   │   └── useRepos.ts         # React hook for repo data management
│   ├── components/
│   │   └── LoadingIndicator.tsx# Sync/loading status UI
│   └── types/
│       └── repo.ts             # TypeScript types + validation
├── docs/preview.svg            # Preview screenshot
├── .env.example                # Environment variables template
└── package.json
```

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000

## Development commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server on port 3000 |
| `npm run build` | Production build |
| `npm run preview` | Preview production build locally |
| `npm run typecheck` | TypeScript type check |
| `npm run lint` | ESLint code quality checks |

## Configuration

Edit `src/config/settings.ts` to customize:

- `githubUsername` — GitHub profile to fetch repos from
- `maxRepos` — max repos per API request (default 100)
- `autoRefreshIntervalMs` — cache TTL in ms (default 5 min)
- `vitePort` — dev server port
- `zoomMin` / `zoomMax` — camera zoom limits

## GitHub API Token (optional)

Create a `.env` file with:

```bash
GITHUB_TOKEN=your_personal_access_token
```

This improves the GitHub API rate limit from 60 to 5,000 requests/hour.
