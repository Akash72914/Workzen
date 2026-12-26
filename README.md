# Workzen

Collaborative project management: workspaces, projects, tasks, Kanban, calendar, reports and notifications.

```
Browser -> Next.js (frontend) -> Express REST API (backend) -> Prisma -> PostgreSQL
                                                            -> Redis (optional cache)
```

The browser only talks to the frontend's own origin. Requests to `/api` are forwarded to the API by Next.js, or by Nginx in production.

## Development

You need Node.js 24 and PostgreSQL.

```bash
cd backend
cp .env.example .env          # fill in DATABASE_URL and JWT_SECRET
npm install
npm run db:deploy             # applies pending migrations, keeps existing data
npm run dev                   # http://localhost:4000

cd ../frontend                # in a second terminal
npm install
npm run dev                   # http://localhost:3000
```

Set `API_PROXY_TARGET` for the frontend if the API is not on `http://localhost:4000`.

| Task | Command |
| --- | --- |
| API tests | `npm test` in `backend`. Uses a separate database: `DATABASE_URL` with `_test` added. Create it first with `createdb`. Needs no Redis; `TEST_REDIS_URL` runs them against a real server, `TEST_WITHOUT_REDIS=true` without a cache. |
| New migration | `npm run db:migrate -- --name describe_the_change` in `backend` |
| Lint | `npm run lint` in `frontend` |
| Production build | `npm run build` and `npm start` in `frontend` |

## Who can do what

| | Owner | Admin | Member |
| --- | --- | --- | --- |
| Open projects | All | All | Only projects they belong to |
| Create, edit, archive and delete projects, manage project teams | Yes | Yes | No |
| Add workspace members | Yes | Yes | No |
| Change roles, remove members, transfer or delete the workspace | Yes | No | No |

Inside a project, managers and members can change tasks. Viewers can only read. A workspace always has exactly one owner; ownership moves with "Transfer ownership" in the settings.

## Cache

Redis keeps copies of the most expensive reads. PostgreSQL stays the only source of truth: without `REDIS_URL`, or while Redis is down, the API reads everything from there.

| Data | Key after `workzen:` | Expires |
| --- | --- | --- |
| Project list | `workspace:{workspaceId}:projects:{scope}` | `REDIS_DEFAULT_TTL` (300 s) |
| Dashboard | `workspace:{workspaceId}:dashboard:{userId}:{scope}:{date}` | 60 s |
| Project details | `project:{projectId}:details` | `REDIS_DEFAULT_TTL` |
| Tasks of a project | `project:{projectId}:tasks` | `REDIS_DEFAULT_TTL` |
| Version | `workspace:{workspaceId}:version`, `project:{projectId}:version` | 24 h |

- **Access** is checked in PostgreSQL on every request, also when the data comes from the cache. `scope` is `all` for owners and admins, and otherwise a hash of the project IDs the member can open at that moment.
- **Invalidation:** every entry stores the version it was loaded under. A change deletes the version, so all older entries stop counting, even one that a slow request stores later. All keys and rules are in `backend/src/services/cache.service.js`.
- **Not cached:** sessions, roles and the profile (read for every access check anyway), single tasks, search and notifications.
- After changing data directly in the database, wait for the entries to expire or delete the versions.

`GET /api/health` reports the cache as `ok`, `unavailable` or `disabled`. It stays healthy without a cache.

## Deployment

Docker Compose runs PostgreSQL, Redis, the API, the frontend and Nginx. Session cookies are only sent over HTTPS, so a domain and a certificate are required.

1. Point the domain to the server. Put `fullchain.pem` and `privkey.pem` in `certs/`.
2. `cp .env.example .env` and replace every placeholder.
3. Start everything. Migrations run before the API starts.

   ```bash
   docker compose up -d --build
   docker compose ps
   curl https://YOUR-DOMAIN/api/health
   ```

Update with `git pull` and `docker compose up -d --build`. Back up first:

```bash
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backup.sql
```

### Vercel, Render, Neon and Upstash

| Service | Settings |
| --- | --- |
| Render (`backend`) | Build `npm ci`, start `npm run db:deploy && npm start`. Set `NODE_ENV=production`, `DATABASE_URL` (Neon), `JWT_SECRET`, `TRUST_PROXY` and `REDIS_URL` |
| Upstash | Copy the TCP URL that starts with `rediss://`, not the REST URL. Choose the region of the API |
| Vercel (`frontend`) | `API_PROXY_TARGET=https://YOUR-API.onrender.com`, set before the build |

### Good to know

Run a single API container: the rate limits are counted in its memory. Reload Nginx after renewing the certificate: `docker compose exec nginx nginx -s reload`.
