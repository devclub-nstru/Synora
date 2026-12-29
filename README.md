# Synora

Synora is a workspace for discovering projects and collaborators, managing join requests, and forming teams.

## Run locally

To start a local PostgreSQL instance, run

```sh
docker compose up -d
docker compose ps
```

Use the local database when starting Synora

```sh
SYNORA_DATABASE_URL="postgresql://synora:synora@127.0.0.1:5433/synora" pnpm dev
```

Open a PostgreSQL session with

```sh
docker compose exec postgres psql -U synora -d synora
```

The Compose volume retains local database data between restarts.

Use Node.js 24 or newer and pnpm.

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. The API and Socket.IO share port 4000 by default. The API loads the root .env explicitly. Set SYNORA_API_PORT to override its port, or PORT when running the API alone. If you change the API port, also set SYNORA_API_URL on the web server and NEXT_PUBLIC_SOCKET_URL for the browser.

Compose exposes PostgreSQL on 127.0.0.1:5433. The root DATABASE_URL may point to a different existing database. Check which database holds your data before selecting the Compose URL shown above. Restart the API after changing .env. Run one copy of pnpm dev and stop any earlier development session with Ctrl+C before starting another. The workspace starts with sample profiles and projects. Select the profile at the bottom of the sidebar to switch between sample profiles, create a profile, or edit the current one.

## Features

- Project and teammate discovery with search and filters
- Project creation, editing, status and position management
- Join requests, owner review, capacity tracking and team membership
- Profiles with skills, preferred roles, portfolio and social links
- Direct and project team conversations, with live workspace updates
- Notifications for applications and messages

## Structure

- `apps/web`: Next.js interface, Tailwind styles and reusable UI components
- `apps/api/src/platform`: Express API, Zod schemas, Socket.IO events and workspace persistence

The API uses PostgreSQL through Drizzle ORM. Set `SYNORA_DATABASE_URL` or `DATABASE_URL` in the process environment or the root `.env` file. The API creates its workspace tables on first start. If the database has no Synora profiles, it imports the existing local `data.json` when available, or creates sample data. Run one API instance with this storage implementation.

For separate hosting, set `SYNORA_API_URL` on the web server to the API base URL, and `NEXT_PUBLIC_SOCKET_URL` when building the web app to the public API URL. The API accepts `PORT` and `WEB_URL` for its listener and browser origin.

## Current delivery status

The profile selector is a local demonstration workflow. Account authentication, OAuth and Cloudinary image uploads are not integrated into this workspace flow. The platform has not been deployed.
