# PPMS — Political Party Management System (Frontend)

React + Vite admin frontend for a Political Party Management System, built for
the Bangladesh party context (national → division → district → thana → union →
ward → unit committees, plus wings & affiliates).

## Design

Applies the **DataMart Enterprise Suite (DMES)** design language
(`DESIGN_CONTEXT from DMES.md`) re-skinned to the party palette:

- **Green** (`#00694a`) primary · **Red** (`#c8102e`) secondary/accent
- Eye-comfort first: no pure white/black, muted tones, tinted shadows
- Full **light/dark** parity — tokens on `[data-theme]`, OS default on first
  visit, persisted to `localStorage['ppms-theme']`
- Token-driven: every colour is a CSS variable in `src/index.css`

## Stack

React 18 · Vite · react-router-dom · lucide-react. No CSS framework — one
token-driven `src/index.css`.

## Run

```bash
npm install
npm run dev        # http://localhost:5175
```

### AI Assistant backend (optional)

The floating AI Assistant works out of the box with built-in demo answers. To wire
it to a **real Claude backend**, run the proxy (which holds the API key server-side)
and point the frontend at it:

```bash
cd server
npm install
export ANTHROPIC_API_KEY=sk-ant-...   # your key (never exposed to the browser)
npm start                             # http://localhost:8787

# then, in the project root, create .env with:
#   VITE_AI_ENDPOINT=http://localhost:8787/api/chat
# and restart `npm run dev`
```

If `VITE_AI_ENDPOINT` is unset or the backend is unreachable, the assistant falls
back to the built-in answers automatically. Swap the model or system prompt in
[server/index.mjs](server/index.mjs).

## Structure

```
src/
  index.css              design tokens + base + all shared component styles
  context/ThemeContext   light/dark theming
  data/
    modules.js           module registry → drives sidebar + ModuleHome screens
    committees.js         scopes, committee types, positions, organogram
    wings.js             wing & affiliate organisations
  components/            AppShell, Sidebar, Topbar, ui.jsx (building blocks)
  lib/aiClient.js        frontend → AI proxy (with demo fallback)
  pages/
    Dashboard.jsx        bespoke overview
    ModuleHome.jsx       generic data-driven module landing (used by ~19 routes)
    Committees.jsx       flagship: organogram tree + config masters
    Members.jsx          directory (search / filter) + digital membership card
    Wings.jsx            wings & affiliates
    Login.jsx / Register.jsx   auth + detailed membership registration
server/
    index.mjs            Express proxy that calls the Claude API (Opus 4.8)
```

Adding a module = one entry in `src/data/modules.js` (icon, accent, KPIs,
tiles). It appears in the nav and gets a full ModuleHome screen automatically.
For a bespoke screen, set `custom` and wire it in `src/App.jsx`.
