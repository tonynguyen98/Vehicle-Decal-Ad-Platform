# Stic — Frontend

Next.js 14 (App Router) + TypeScript UI. Communicates with the backend via a Next.js rewrite proxy so all API calls stay on the same origin (`/api/*` → `http://localhost:4000/api/*`).

## Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout (Nav always rendered)
│   │   ├── page.tsx                # Login / user selector
│   │   ├── globals.css             # Design tokens, base styles, Leaflet CSS
│   │   ├── admin/
│   │   │   └── page.tsx            # Admin dashboard (all campaigns + users)
│   │   └── campaigns/
│   │       ├── page.tsx            # Campaign list (role-filtered)
│   │       ├── new/
│   │       │   └── page.tsx        # Create campaign form (advertiser only)
│   │       └── [id]/
│   │           └── page.tsx        # Campaign detail, edit mode, geofence map
│   ├── components/
│   │   ├── Nav.tsx                 # Top navigation bar
│   │   └── GeofenceMap.tsx         # Leaflet map (SSR-disabled, click-to-place)
│   └── lib/
│       └── api.ts                  # Typed fetch wrappers + shared interfaces
├── next.config.js                  # /api/* rewrite proxy to backend
├── package.json
└── tsconfig.json
```

## Running

```bash
npm install
npm run dev     # starts Next.js (port 3000) AND the backend (port 4000) together
```

Or Next.js only (if the backend is already running separately):

```bash
npx next dev
```

## Pages

| Route                  | Who can access          | What it does                                                 |
|------------------------|-------------------------|--------------------------------------------------------------|
| `/`                    | everyone                | Login screen — pick a user to set `userId` in localStorage   |
| `/campaigns`           | all roles               | List of campaigns filtered by role                           |
| `/campaigns/new`       | advertiser              | Form to create a new campaign                                |
| `/campaigns/:id`       | all roles               | Campaign detail with geofence map, hero image, enrolled drivers |
| `/admin`               | admin                   | Full platform overview — all campaigns and all users         |

## Key Features

### Role-based UI
The user ID and role are stored in `localStorage` after login. Every page reads these on mount and adjusts what it shows — edit buttons, enrollment controls, and admin sections are conditionally rendered by role.

### Campaign Detail (`/campaigns/:id`)
- **Hero image** — upload a decal preview image; stored as base64 in `localStorage` keyed by campaign ID (`campaign_hero_<id>`). No server upload needed.
- **Geofence map** — Leaflet map showing a circle overlay for the campaign's delivery zone. In edit mode, click anywhere on the map to reposition the center; adjust radius in miles via the input.
- **Edit mode** — advertisers (own campaigns) and admins can toggle inline editing for name, budget, dates, status, and geofence. Saves via `PATCH /api/campaigns/:id`.

### Geofence Map (`GeofenceMap.tsx`)
- Loaded via `next/dynamic` with `ssr: false` to avoid Leaflet's `window` dependency at SSR time
- Uses `useRef` inside the click handler to avoid stale closure issues with `useMapEvents`
- Radius input is in **miles**; converted to meters before saving to the API

## API Client (`src/lib/api.ts`)

All backend calls go through typed wrappers in `api.ts`. The `x-user-id` header is automatically attached to every request.

```ts
api.getCampaigns(userId)
api.getCampaign(userId, id)
api.createCampaign(userId, { name, budget, startDate, endDate })
api.updateCampaign(userId, id, { name?, budget?, status?, geofenceLat?, geofenceLng?, geofenceRadius? })
api.enroll(userId, campaignId)
api.unenroll(userId, campaignId)
api.adminGetCampaigns(userId)
api.adminGetUsers(userId)
```

## Design System

Global CSS variables defined in `globals.css`:

| Token        | Value     | Usage               |
|--------------|-----------|---------------------|
| `--bg`       | `#0a0a0f` | Page background     |
| `--surface`  | `#111118` | Cards               |
| `--accent`   | `#6c63ff` | Primary purple      |
| `--accent2`  | `#ff6584` | Errors / warnings   |
| `--green`    | `#3ddc84` | Active status       |
| `--yellow`   | `#ffd166` | Paused status       |
| `--muted`    | `#6b6b80` | Secondary text      |

Fonts: [Syne](https://fonts.google.com/specimen/Syne) (display) + [DM Mono](https://fonts.google.com/specimen/DM+Mono) (labels/code).
