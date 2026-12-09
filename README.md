# sleep-well-backend

REST API for **SleepWell**, an iOS app (UIKit) that turns healthy sleep into a growing night sky: track a night, earn coins and streaks, collect sky objects and spend coins in the Sky shop.

- **Stack:** NestJS 12 · Fastify · PostgreSQL 16 · Prisma 7 · JWT (email + password)
- **Docs:** Swagger UI at `/docs`, OpenAPI JSON at `/docs/openapi.json`
- **Conventions:** JSON in `snake_case`; every error is `{ "status": 400, "message": "..." }`; protected routes need `Authorization: Bearer <access_token>`

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | – | Create account → `{ access_token, user }` |
| POST | `/auth/login` | – | Log in → `{ access_token, user }` |
| GET / PATCH | `/me` | ✓ | Profile, onboarding answers, sleep schedule, coins, streak |
| GET | `/sleep/current` | ✓ | Running sleep session or `null` |
| POST | `/sleep/start` | ✓ | Go to sleep |
| POST | `/sleep/:id/finish` | ✓ | Wake up → reward (stage, coins) and streak |
| GET | `/sky?range=week\|month&date=YYYY-MM-DD` | ✓ | Nights of the week/month with their sky objects + stats |
| GET | `/sky/nights/:id` | ✓ | One night in detail |
| GET | `/shop/items` | ✓ | Sky shop catalog with `owned` / `active` flags and coin balance |
| POST | `/shop/items/:id/purchase` | ✓ | Buy an item (atomic coin check) |
| POST | `/shop/items/:id/activate` | ✓ | Choose what grows on the sky tonight |
| GET | `/community/stats` | – | Total hours slept by all users |
| GET | `/static/sky/*.png` | – | Sky object images |

### Reward rules (`src/sleep/sleep-rules.ts`)

| Stage | When | Coins | Streak |
|---|---|---|---|
| `TOO_EARLY` | slept < 3 h | 0 | unchanged |
| `BRIGHT` | reached the goal and woke ≤ 60 min after the scheduled time | 500 | +1 (restarts at 1 after a gap) |
| `DIM` | anything else | up to 350, in proportion to the goal | reset to 0 |

Only the first counted sleep of a night pays out. A night belongs to the local date of `started_at − 12 h`, so falling asleep at 01:00 still counts for the previous evening.

## Local development

Requirements: Node 22+, pnpm 11, Docker.

```bash
cp .env.example .env
docker compose up -d          # PostgreSQL on :5432
pnpm install                  # also generates the Prisma client
pnpm db:migrate               # apply migrations
pnpm db:seed:demo             # sky items + demo@sleepwell.app / sleepwell123
pnpm start:dev                # http://localhost:3000/docs
```

Tests (the e2e suite needs the database running):

```bash
pnpm test        # unit: reward/streak rules, time helpers, sky ranges
pnpm test:e2e    # register → onboarding → sleep → reward → sky → shop
pnpm lint
```

> For the iOS simulator use `http://localhost:3000`; for a real device, the machine's LAN IP.

## Deploy to a VPS

The VPS needs Docker and a domain (or `<server-ip>.sslip.io`) pointing to it. Caddy issues the HTTPS certificate, which iOS requires (ATS).

```bash
git clone <repo> && cd sleep-well-backend
cp deploy/.env.example deploy/.env    # set DOMAIN, POSTGRES_PASSWORD, JWT_SECRET
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d --build
# once: seed the catalog (add -e SEED_DEMO=true for the demo account)
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env exec api node dist/database/seed.js
```

Migrations run automatically when the `api` container starts. To update: `git pull` and repeat the `up -d --build` command.

## Project structure

```
src/
  auth/        register, login, global JwtAuthGuard
  users/       /me
  sleep/       sessions, reward + streak rules (pure, unit-tested)
  sky/         nights by week/month, night detail
  shop/        catalog, purchase, activate
  community/   public stats
  common/      error filter, decorators, validators, time helpers, presenters
  database/    seed script
  prisma/      PrismaService
prisma/        schema + migrations
static/sky/    sky object images (from the Figma design)
deploy/        production compose + Caddy
```
