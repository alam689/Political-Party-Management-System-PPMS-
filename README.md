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
  visit, persisted to `localStorage['ppms-theme']`; append `?theme=light` or
  `?theme=dark` to any URL to force the initial theme (demo links, screenshots)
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

## Registration module (front end)

The first fully functional module. State lives in `RegistrationContext`
(localStorage-backed) so public submissions appear in the admin queue.

| Route | Screen |
|---|---|
| `/register` | 7-step applicant wizard: validation per step, wing eligibility rules, draft auto-save & resume, client-side image downscaling, review & declarations, success screen with application number |
| `/register?mode=admin` | Same wizard in admin-assisted mode (returns to the queue) |
| `/register/track` | Applicant status tracking by application number + mobile; shows the digital card once approved |
| `/members/registration` | Admin approval queue: status tabs, search/filters, bulk actions, CSV export, detail drawer with verification checklist, duplicate detection, request-info / reject / approve (issues member ID + card), activity log |

Key files: `src/pages/Register.jsx`, `src/pages/Registration.jsx`,
`src/pages/TrackApplication.jsx`, `src/components/registration/*`,
`src/context/RegistrationContext.jsx`, `src/lib/validation.js`,
`src/data/registration.js`.

## Module kit (front end)

All 25 modules are functional on the front end. They share one kit:

| Piece | File | Purpose |
|---|---|---|
| Entity store | `src/context/DataContext.jsx` | `useCollection(name, seedFn)` — CRUD over a named collection, persisted to `localStorage` (`ppms-data-v1`). Swap the action bodies for API calls later. |
| Toasts | `src/context/ToastContext.jsx` | `useToast()` feedback |
| Data table | `src/components/kit/DataTable.jsx` | search, faceted filters, sort, pagination, selection + bulk bar, tabs |
| Forms | `src/components/kit/EntityForm.jsx` | schema-driven fields with validation; `FormDrawer` wraps them |
| Drawer, bits | `src/components/kit/Drawer.jsx`, `Bits.jsx` | record drawer, status pills, detail grid, confirm dialog, activity log, module layout |
| Charts | `src/components/kit/Charts.jsx` | SVG bar list, columns, donut, line, sparkline (theme-aware) |
| Calendar, Kanban | `src/components/kit/Calendar.jsx`, `Kanban.jsx` | month grid, drag-and-drop board |
| Seeds | `src/data/seed/*.js` | deterministic demo data per module |

Module pages live in `src/pages/modules/*.jsx` (plus `Members`, `Committees`,
`Wings`, `Dashboard` in `src/pages`). Cross-module links: registration approval
creates a member; fees, donations and marketplace fund shares post into the
`payments` collection that Finance and Analytics read; marketplace disputes
open Complaints cases; Leadership vacancies come from Committees.

Clear `localStorage` (or use each module's reset where offered) to return to seed data.

## Roadmap

[ROADMAP.md](ROADMAP.md) describes the target functionality of each module, the
delivery phases, and the **Marketplace** module (member-to-member e-commerce
with a party-fund contribution on every sale).

Adding a module = one entry in `src/data/modules.js` (icon, accent, KPIs,
tiles). It appears in the nav and gets a full ModuleHome screen automatically.
For a bespoke screen, set `custom` and wire it in `src/App.jsx`.
