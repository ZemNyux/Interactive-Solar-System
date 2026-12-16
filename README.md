# ZemNyux · GitHub Web

<p align="center">
  <img src="docs/preview.svg" width="100%" alt="ZemNyux GitHub Web preview" />
</p>

Interactive "spider web" of the [ZemNyux](https://github.com/ZemNyux) GitHub profile.
Instead of a solar system, the center of the universe is now the profile itself:
every node of the web is a real public repository, grouped into glowing language
branches (C#, JavaScript, HTML, CSS, C++, Python, C, TypeScript, Other).

Built with HTML5 Canvas + React 18 + TypeScript + Vite. Custom force-directed
physics runs at 60 fps — no external graph libraries.

## Features

- Force-directed web of all public repositories, hanging on language branch hubs
- Zoom with mouse wheel / pinch, pan by dragging the background
- Drag any node — the web stretches and bounces back organically
- Click a node: smooth fly-to camera + info panel (description, language, stars, created date)
- Double-click a repo node: opens the GitHub repository in a new tab
- Live search highlight, language branch filter chips
- Starry background with parallax, twinkling stars, nebula glow, node pulses,
  rotating hub rings, animated dashed link highlights
- Pause / resume physics, zoom buttons, reset view
- Keyboard: `Space` — pause, `+` / `-` — zoom, `0` — reset, `Esc` — deselect
- Responsive layout for phones

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000
