# Stic — Backend

Node.js + Express REST API. Serves all business logic and persists data to a local SQLite file via `sql.js`.

## Structure

```
backend/
├── src/
│   ├── index.js          # Express app entry point, CORS, route mounting
│   ├── db.js             # sql.js setup, migrations, seed data, query helpers
│   ├── middleware.js      # requireAuth + requireRole middleware
│   └── routes/
│       ├── campaigns.js  # Campaign CRUD + enroll/unenroll endpoints
│       └── admin.js      # Admin-only views (all campaigns, all users)
├── package.json
└── package-lock.json
```

The SQLite database lives at `../data/platform.db` and is created automatically on first run.

## Running

```bash
npm install
npm start        # production (node src/index.js)
npm run dev      # development with auto-restart (nodemon)
```

API runs on **http://localhost:4000**.

## Authentication

All requests require an `x-user-id` header. The middleware resolves it to a user record and attaches it to `req.user`. No passwords — this is an internal platform prototype.

```
x-user-id: adv-1     → Nike Ads (advertiser)
x-user-id: adv-2     → Coca-Cola (advertiser)
x-user-id: drv-1     → Alex Rivera (driver)
x-user-id: drv-2     → Jordan Kim (driver)
x-user-id: drv-3     → Sam Patel (driver)
x-user-id: admin-1   → Platform Admin (admin)
```

## API Reference

### Campaigns

| Method   | Path                        | Role              | Description                            |
|----------|-----------------------------|-------------------|----------------------------------------|
| `POST`   | `/api/campaigns`            | advertiser        | Create a new campaign                  |
| `GET`    | `/api/campaigns`            | all               | List campaigns (filtered by role)      |
| `GET`    | `/api/campaigns/:id`        | all               | Campaign detail + enrolled drivers     |
| `PATCH`  | `/api/campaigns/:id`        | advertiser, admin | Edit campaign fields + geofence        |
| `POST`   | `/api/campaigns/:id/enroll` | driver            | Enroll in a campaign                   |
| `DELETE` | `/api/campaigns/:id/enroll` | driver            | Unenroll from a campaign               |

### Admin

| Method | Path               | Role  | Description                          |
|--------|--------------------|-------|--------------------------------------|
| `GET`  | `/api/admin/campaigns` | admin | All campaigns with enrollment counts |
| `GET`  | `/api/admin/users`     | admin | All users with active campaign info  |

### Request Bodies

**Create campaign** (`POST /api/campaigns`):
```json
{
  "name": "Summer Road Trip",
  "budget": 5000,
  "startDate": "2026-06-01",
  "endDate": "2026-08-31"
}
```

**Edit campaign** (`PATCH /api/campaigns/:id`) — all fields optional:
```json
{
  "name": "Updated Name",
  "budget": 7500,
  "startDate": "2026-06-01",
  "endDate": "2026-09-30",
  "status": "paused",
  "geofenceLat": 34.0522,
  "geofenceLng": -118.2437,
  "geofenceRadius": 8047
}
```

> Geofence radius is stored in **meters**. The frontend converts to/from miles.

## Database Schema

```sql
users (
  id TEXT PRIMARY KEY,
  name TEXT,
  role TEXT          -- 'advertiser' | 'driver' | 'admin'
)

campaigns (
  id TEXT PRIMARY KEY,
  advertiser_id TEXT,
  name TEXT,
  budget REAL,
  start_date TEXT,
  end_date TEXT,
  status TEXT,       -- 'active' | 'paused' | 'completed'
  created_at TEXT,
  geofence_lat REAL,
  geofence_lng REAL,
  geofence_radius REAL
)

enrollments (
  id TEXT PRIMARY KEY,
  driver_id TEXT,
  campaign_id TEXT,
  enrolled_at TEXT
)
```

## Business Rules

- Drivers can only be enrolled in **1 active campaign at a time**
- A campaign is active when `status = active` AND `end_date >= today`
- Advertisers can only edit their **own** campaigns; admins can edit any
- Drivers receive a 403 on any edit attempt
