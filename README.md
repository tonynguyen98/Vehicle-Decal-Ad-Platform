# Vehicle Decal Ad Platform

This platform connects **advertisers** who want their brand on the road with **drivers** who earn by displaying decal campaigns on their vehicles. Advertisers create campaigns with budgets and geofenced zones, drivers browse and opt in, and an admin team manages the full platform.

## Repository Structure

```
Ad Platform/
├── backend/        # Node.js + Express REST API (port 4000)
├── frontend/       # Next.js 14 app (port 3000)
└── data/
    └── platform.db # SQLite database (auto-created on first run)
```

## Quick Start

> **One command** — the frontend dev script starts both servers automatically.

```bash
cd frontend
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

If you prefer to run servers separately:

```bash
# Terminal 1 — API
cd backend && npm install && npm start

# Terminal 2 — UI
cd frontend && npm install && npm run dev
```

## Tech Stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Frontend | Next.js 14 (App Router), TypeScript     |
| Backend  | Node.js, Express                        |
| Database | SQLite via sql.js (file-persisted)      |
| Maps     | Leaflet + react-leaflet                 |
| Auth     | Header-based (`x-user-id`)              |

## Test Accounts

The database is seeded automatically on first run. Pick any `x-user-id` from the login screen:

| ID       | Name           | Role       |
|----------|----------------|------------|
| adv-1    | Nike Ads       | advertiser |
| adv-2    | Coca-Cola      | advertiser |
| drv-1    | Alex Rivera    | driver     |
| drv-2    | Jordan Kim     | driver     |
| drv-3    | Sam Patel      | driver     |
| admin-1  | Platform Admin | admin      |

## Role Capabilities

| Feature                          | Advertiser | Driver | Admin |
|----------------------------------|:----------:|:------:|:-----:|
| Create campaigns                 | ✓          |        | ✓     |
| Edit campaigns                   | own only   |        | ✓     |
| Browse active campaigns          |            | ✓      | ✓     |
| Enroll / unenroll in a campaign  |            | ✓      |       |
| View enrolled drivers            | own only   |        | ✓     |
| View all users & campaigns       |            |        | ✓     |

## Business Rules

- Drivers can be enrolled in **1 active campaign at a time**
- A campaign is active when `status = active` AND `end_date >= today`
- Once a campaign expires the driver is freed to join another
- Advertisers can run **unlimited concurrent campaigns**
- Multiple drivers can enroll in the same campaign
- Geofence radius is stored in meters internally, displayed in miles
- Hero images are stored in `localStorage` per campaign (browser-only, no upload server needed)
