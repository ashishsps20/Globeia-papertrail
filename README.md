# PaperTrail

PaperTrail helps document operations staff find overdue orders, choose what to work on first, and record progress. Customers can check the progress of an individual order with its reference and email.

## Run locally

Use Node.js **22.14.0** and npm **10.9.2**. From the repository root, run these commands on Windows or Unix.

```sh
node scripts/setup.mjs
node scripts/test.mjs
node scripts/dev.mjs
```

Setup uses `npm ci` in each application, generates Prisma Client in the server, applies migrations, and imports missing sample references. Existing orders and history survive restart.

### Run the applications independently

In one terminal, start the API.

```sh
cd server
npm install
npm run dev
```

In a second terminal, start the client.

```sh
cd client
npm install
npm run dev
```

The server prepares the database on startup. Its `npm start` script runs the compiled backend after `npm run build`.

| Page | Local URL |
| --- | --- |
| Operations orders | http://127.0.0.1:5173/ |
| Daily worklist | http://127.0.0.1:5173/worklist |
| Customer tracking | http://127.0.0.1:5173/track |
| API health | http://127.0.0.1:3001/api/health |

Try **PT-1003** with **mei.tanaka@example.com** on the tracking page. Use **PT-1004** with **lucas.pereira@example.com** to see the generic paused message.

No environment setup is required. You can put optional overrides in `server/.env`. Optional overrides are listed in [server/.env.example](server/.env.example). Set `APP_TODAY` to a valid YYYY-MM-DD business date or leave it at **2027-01-11**. The API listens on loopback and Vite proxies `/api` to it. The default database is `data/papertrail.db`. The server also reads any existing root `.env` for compatibility. If you change `API_PORT` while running the client independently, set the same port in the client terminal for the Vite proxy. An optional SQLite `DATABASE_URL` can use an absolute `file:` path or a path relative to the repository root.

## How orders work

- Service targets start on the first weekday after receipt. Police certificates get 10 working days, apostilles get 7, and fingerprinting gets 3. Weekdays count even on public holidays. Holds leave the service deadline in place because historical hold durations are incomplete.
- A due date before the business date is late. The business date through two working days ahead is at risk. Due today has its own marker. Delivered orders have a completion status. Stage age uses the business calendar and audit events use actual UTC timestamps.
- Import standardizes reference and email casing and whitespace. The two Priya records retain their references and get duplicate warnings. PT-1009 keeps its missing hold reason so staff can investigate it and resume to Documents checked. Imported orders start with empty timelines.
- The mutation API checks the current stage and version. Each change and its audit event commit together. An operator name is a typed attribution for this exercise. Staff APIs are unauthenticated and require access controls before public use. A public deployment would also need lookup rate limits and an operational abuse policy.

## Part 2 · Choosing the ten

Rank open orders by the earlier of their service due date and requested customer date. If there is no customer date, use the service due date. This brings forward real customer urgency while keeping the service-risk label tied to the official target. For example, PT-1011 needs attention by 14 January even though its service target is 22 January. For equal deadlines, issued orders come first because delivery can close them quickly. The next tie-breakers are the oldest current-stage date and reference. Holds stay eligible for follow-up. Possible duplicates remain separate pending staff review.

An order blocked by an outside party can take a slot every day while staff wait for a response. I would ask the lead when that order becomes actionable again and what evidence they use to set a follow-up date.

## Project layout

- [client](client) owns the React and Vite app, frontend response types, and client tests. Its `package.json` and `package-lock.json` govern the independent install.
- [server](server) owns the Express API, Prisma, SQLite access, and backend tests. Routes connect validators and middleware to controllers that call services. Pure business rules live in `server/src/utils`.
- [data](data) holds the original sample and the ignored development database. [scripts](scripts) contains the root launchers, which use only Node.js built-ins.

## Code and checks

| File | What to look for |
| --- | --- |
| [server/src/utils/businessDays.ts](server/src/utils/businessDays.ts) | UTC business days and service targets |
| [server/src/validators/orderValidator.ts](server/src/validators/orderValidator.ts) and [server/src/services/orderActions.ts](server/src/services/orderActions.ts) | Zod action schemas and the atomic Prisma write |
| [server/src/utils/stageTransition.ts](server/src/utils/stageTransition.ts) | Allowed stage transitions |
| [server/src/utils/priority.ts](server/src/utils/priority.ts) | Ranking, reasons, and next actions |
| [server/src/services/trackingService.ts](server/src/services/trackingService.ts) | Customer response allowlist |
| [server/prisma/schema.prisma](server/prisma/schema.prisma) | Orders and audit history |
| [HANDOFF.md](HANDOFF.md) | TypeScript walkthrough, practice change, and demo outline |

`node scripts/test.mjs` runs all tests, both TypeScript checks and builds, and client ESLint. The frontend tests filter behavior with Node?s test runner. Backend Vitest and Supertest cover the real API with migrated temporary databases, including exact sample ranks, stale writes, audit rollback, and the customer response shape.
