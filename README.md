# MAVEN Inventory

**Smart IT Asset & Inventory Management**

Enterprise-grade IT inventory management for network equipment, repeaters, servers, laptops, and warehouse assets.

## Quick Start (Docker — recommended)

**Prerequisites:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

```bash
docker compose up --build
```

Wait until all services are healthy (~1–2 minutes on first run), then open:

**http://localhost:5173**

### Demo logins (password: `password123`)

| Email | Role |
|-------|------|
| `admin@maven.io` | Super Admin |
| `manager@maven.io` | Inventory Manager |
| `tech@maven.io` | Technician |
| `viewer@maven.io` | Viewer |

### Docker commands

```bash
# Start in background
docker compose up -d --build

# View logs
docker compose logs -f

# Stop everything
docker compose down

# Stop and remove all data (fresh start)
docker compose down -v
```

## Architecture

| Service | Container | Port | Description |
|---------|-----------|------|-------------|
| **client** | maven-inventory-ui | `5173` | React app (Nginx) |
| **server** | maven-inventory-api | internal | Express REST API |
| **db** | maven-inventory-db | internal | PostgreSQL 16 |

The UI proxies `/api` and `/uploads` to the API automatically — use **http://localhost:5173** only.

## Features

- Dashboard with KPIs, charts, and activity timeline
- Asset management (CRUD, photos, QR codes, Excel export)
- Repeater module with signal strength and maintenance history
- Location management (warehouses, offices, field sites)
- Audit logs and device transfer history
- Role-based access (Super Admin, Inventory Manager, Technician, Viewer)
- Dark / light mode

## Local development (without Docker)

```bash
npm run install:all
# Start PostgreSQL separately, then:
npm run db:setup --prefix server
npm run dev
```

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts
- **Backend:** Node.js, Express, Prisma, JWT
- **Database:** PostgreSQL 16

## License

Proprietary — Maven Inventory © 2025
