# PaperTrail — Document Order Tracking and Prioritisation System

PaperTrail is a local application built for the Globeia Engineering Internship take-home assessment. It gives operations staff a dashboard for tracking document orders and a daily worklist of up to ten priorities. Customers can check one order using its reference and the email they placed it with.

## Problem statement

Globeia's operations team tracks police certificates, apostilles and fingerprinting orders in spreadsheets. Staff can miss approaching deadlines, customers often contact the team for updates, and the team has limited capacity each day. PaperTrail makes overdue work visible, provides a self-service tracking page and explains which orders to work on first.

## Key features

- **Operations dashboard.** See counts by status and risk, search by reference or customer name, combine stage, risk and service filters, and sort by service due date.
- **Working-day deadlines.** Derive due dates and risk from the receipt date, service target and simulated business date. Mark orders due today.
- **Stage changes and audit history.** Advance one stage, put an order on hold with a reason or return it to its saved stage. Review who made each change and when.
- **Customer tracking.** Verify the reference and email together and return a limited, plain-language progress summary.
- **Daily worklist.** Show up to ten open orders with a ranking reason and a suggested next action for each.
- **Data warnings.** Flag possible duplicates, imported holds with missing reasons and customer dates earlier than the service target.
- **Automated checks.** Exercise frontend filtering, backend business rules and the HTTP API against migrated SQLite test databases.

## Technology stack

| Area | Technology |
| --- | --- |
| Client | React 19, React Router 7, Vite 7, Tailwind CSS 4 and Lucide icons |
| Language | TypeScript 5.9 in strict mode on both applications |
| Server | Node.js 22, Express 5 and Zod 4 for runtime validation |
| Persistence | Prisma ORM 6, Prisma Migrate and SQLite |
| Testing | Vitest and Supertest on the server, Node.js test runner on the client |

SQLite fits a local assessment because the reviewer can run a migrated database from a file without provisioning a database server. Separate npm applications give the client and server their own dependencies and build commands. The Express API owns validation, business rules and persistence. React renders the UI and communicates with Express over HTTP.

## System architecture

```mermaid
flowchart LR
    UI["React client"] -->|HTTP JSON| API["Express API"]
    API --> Routes["Routes"]
    Routes --> Validation["Zod middleware on POST routes"]
    Routes -->|GET| Controllers["Controllers"]
    Validation --> Controllers
    Controllers --> Services["Services"]
    Services --> Rules["Business rules in utilities"]
    Services --> Prisma["Prisma ORM"]
    Prisma --> DB[("SQLite")]
    Tests["Vitest and Supertest"] -.-> API
    Tests -.-> Rules
```

Routes connect HTTP requests to controllers. Validation middleware parses mutation and tracking bodies before a controller uses them. Services coordinate database access and response mapping. Utilities handle dates, transitions and ranking independently of HTTP. API tests instantiate the Express app with a temporary database.

## Project structure

```text
PaperTrail/
├── client/                 React and Vite app with its own package and lockfile
│   ├── src/
│   │   ├── components/     Dashboard, order details, stage tracker and history
│   │   ├── pages/          Orders, worklist and customer tracking
│   │   ├── hooks/
│   │   ├── services/       HTTP requests
│   │   ├── types/
│   │   └── utils/
│   └── tests/
├── server/                 Express app with its own package and lockfile
│   ├── prisma/             Schema, migrations and sample seed
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── validators/
│   └── tests/
├── data/                   Original Globeia sample
├── scripts/                Setup, checks and development launchers
└── HANDOFF.md              Learning notes and walkthrough outline
```

## Getting started

Use **Node.js 22.14.0** and **npm 10.9.2**. After cloning, run these commands from the repository root on Windows or Unix.

```sh
node scripts/setup.mjs
node scripts/test.mjs
node scripts/dev.mjs
```

Setup installs both lockfiles with `npm ci`, generates Prisma Client, applies the committed migration and imports the sample into `data/papertrail.db` by default. Database setup runs again when the API starts. It adds missing references and preserves existing edits and audit history. The test launcher runs once and exits. The development launcher starts both applications. Press Ctrl+C to stop them.

| Page | Default URL |
| --- | --- |
| Operations dashboard | http://127.0.0.1:5173/ |
| Today's worklist | http://127.0.0.1:5173/worklist |
| Customer tracking | http://127.0.0.1:5173/track |
| API health | http://127.0.0.1:3001/api/health |

Try **PT-1003** with `mei.tanaka@example.com` in Customer tracking. To see a paused order, use **PT-1004** with `lucas.pereira@example.com`.

No environment file is required. Optional overrides go in `server/.env`. See [the environment template](server/.env.example). The API resolves settings from process variables first, then `server/.env`, then a root `.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_TODAY` | `2027-01-11` | Simulated business date. Set a valid `YYYY-MM-DD` value and restart development. |
| `API_PORT` | `3001` | Loopback API port. The root dev launcher passes it to Vite's `/api` proxy. |
| `DATABASE_URL` | `file:data/papertrail.db` | SQLite file. Use an absolute `file:` path or a path relative to the repository root. |

After setup, the apps can also run in separate terminals with `npm --prefix server run dev` and `npm --prefix client run dev`. For a custom API port with this approach, export the same `API_PORT` in the client terminal so Vite can reach the API.

## Business rules

| Service | Target working days |
| --- | ---: |
| Police certificate | 10 |
| Apostille | 7 |
| Fingerprinting | 3 |

The received date is day zero. Day one is the first Monday–Friday working day strictly after receipt. Weekday public holidays count as normal working days. Calendar arithmetic uses UTC date-only values.

On **11 January 2027** by default, an undelivered order is **Late** if its service due date has passed, **At risk** if due today or within the next two working days, and **On track** otherwise. Delivered orders have their own completion status. Stage age and new `stageSince` dates use the simulated business date. Audit events use real UTC timestamps.

**Received → Documents checked → Submitted → Issued → Delivered.** A staff operator can put an order on hold from any of the four stages before delivery. A new hold requires a nonblank reason and stores the current stage. Resume restores that stage and clears the active hold fields. The server uses the saved state to compute the destination and rejects illegal actions, including advancing a held order and changing a delivered order.

## Sample data verification

The [original sample](data/orders.json) contains 12 orders. With a fresh seed and the default date, the orders API returns these counts.

| Total | Open | Delivered | Late | At risk | On track | On hold |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 12 | 11 | 1 | 4 | 4 | 3 | 2 |

Late, at risk and on track add up to the 11 open orders. The two holds are counted among those same open orders. Combining **On hold** and **Late** gives just **PT-1009**, due 6 January. The other hold, **PT-1004**, is on track with a service deadline of 18 January. **PT-1002** is due today, 11 January. **PT-1003** was received Thursday, 7 January, and is at risk with a Tuesday, 12 January deadline after the weekend.

## Assumptions and data quality decisions

The assessment specifies the working-day targets and the sample cleanup rules. The import validates the JSON and preserves the source file. Holds leave the receipt-based deadline in place because the sample lacks a complete record of hold durations. The API starts imported orders with empty histories and records changes from that point forward.

| Order | Handling |
| --- | --- |
| PT-1003 | Trim and lowercase the stored email and apply the same normalisation on lookup. Trim references and uppercase them. |
| PT-1006 | Keep the Saturday, 2 January receipt date. Start counting Monday, 4 January. The service deadline is 15 January. |
| PT-1007 and PT-1008 | Keep both references. Matching normalised email, service, receipt date and requested date triggers a warning for staff review. |
| PT-1009 | Preserve the imported hold with a missing reason and flag it. Its saved stage allows resume to Documents checked. New holds require a reason. |
| PT-1005 | Preserve the completed order and its 5 January delivery-stage date. Its service deadline was 30 December, and it counts as delivered. |
| PT-1011 | Keep the 14 January customer date alongside the 22 January service target. The earlier date changes priority and the service risk remains on track. |

I used customer dates for worklist priority while keeping risk tied to the Globeia service targets. The worklist also keeps eligible holds and distinct references visible so staff can follow up and investigate.

## Part 2 — Daily order prioritisation

**Selection.** Take up to ten distinct open references ordered by the earlier of the service deadline and the customer-requested date. Use the service deadline when the customer date is absent. This brings forward orders with a customer commitment without changing their service risk. For equal deadlines, put issued orders first because they are ready for delivery, then sort by oldest stage start and finally by reference. Delivered orders are complete and excluded. Held orders stay eligible for follow-up. Each entry gives a reason and next action.

**Sample.** Noah Fischer's police certificate, PT-1011, is needed by 14 January 2027. That date moves it from eleventh by service deadline to ninth in the worklist. Its service target remains 22 January 2027 and its service risk is on track.

**Poor selection.** An order waiting on an external party can fill a slot every morning while staff can do nothing to move it forward.

**Question for the operations lead.** When does a blocked order become actionable again, and what information should staff use to set its next follow-up date?

## Database design

The [Prisma schema](server/prisma/schema.prisma) defines an `Order` keyed by reference and an `OrderHistory` row for each recorded action. Service, stage and action use enums. Order business dates are ISO date strings. `neededBy`, `heldFrom` and `holdReason` are nullable. History includes the previous and next stages, optional reason, typed operator name and actual timestamp. Its composite index covers reference, timestamp and ID, and the API returns the newest events first with ID as the tie-breaker.

```mermaid
erDiagram
    Order ||--o{ OrderHistory : records
    Order {
        string reference PK
        string customerName
        string email
        Service service
        string receivedOn
        Stage stage
        string stageSince
        string neededBy
        Stage heldFrom
        string holdReason
        int version
    }
    OrderHistory {
        int id PK
        string reference FK
        OrderAction action
        Stage previousStage
        Stage nextStage
        string reason
        string operator
        DateTime occurredAt
    }
```

Each [order mutation](server/src/services/orderActions.ts) updates the order and inserts the history event in one transaction. Each update matches the submitted `version` and increments it. Competing updates at the same version can therefore result in a `409 Conflict` asking the stale client to refresh. If the audit insert fails, the update rolls back.

## API documentation

| Method | Endpoint | Purpose | Input |
| --- | --- | --- | --- |
| GET | `/api/health` | Report that the API is running | None |
| GET | `/api/orders` | Get the business date, counts and staff orders | None. Filters run in the client. |
| GET | `/api/orders/:reference` | Get staff details and audit history | Order reference in the path |
| POST | `/api/orders/:reference/actions` | Advance, hold or resume an order | Reference in the path. JSON with `action` (`ADVANCE`, `HOLD` or `RESUME`), `operator` (up to 100 characters) and `version` (current nonnegative integer). `HOLD` also requires a nonblank `reason` (up to 500 characters). |
| GET | `/api/worklist` | Get the ranked list, selection reasons and suggested actions | None |
| POST | `/api/track` | Get customer-safe progress for one order | JSON with `reference` (up to 100 characters) and `email` (up to 254 characters) |

Send request bodies with `Content-Type: application/json`. On a fresh seed, holding PT-1003 with its current version returns `{"reference":"PT-1003","stage":"ON_HOLD","version":1}`.

```http
POST /api/orders/PT-1003/actions
Content-Type: application/json

{"action":"HOLD","operator":"Ashish","version":0,"reason":"Need a clearer scan"}
```

The following request returns the generic paused message with `targetDate: null` for PT-1004.

```http
POST /api/track
Content-Type: application/json

{"reference":"PT-1004","email":"lucas.pereira@example.com"}
```

## Customer privacy

The tracking endpoint accepts a reference and email in a POST body and matches both on the same database row after normalisation. An unknown reference, wrong email or invalid lookup fields yield the same generic `404` message. API responses use `Cache-Control: no-store`.

The [tracking service](server/src/services/trackingService.ts) builds an explicit response with `reference`, readable `service`, `progress`, `nextStep` and nullable `targetDate`. It excludes names, emails, internal hold reasons, saved stages, audit history, operator names, warnings, worklist ranks and database identifiers. Late, paused and delivered orders omit the target date in the UI. A paused order gets a generic support message.

The assessment permits staff to type an operator name. Staff routes are unauthenticated for this local exercise, and the typed name is an attribution entered by the operator. A public deployment requires staff authentication and authorisation.

## Automated testing

**38 tests passed in a clean checkout** (1 client test and 37 server tests). Both TypeScript checks and production builds passed, along with client ESLint. The client test checks combined search, filtering and sort behaviour. The backend uses Vitest for business rules and Supertest for the live Express handlers with migrated, temporary SQLite databases.

| Area | Scenarios |
| --- | --- |
| Dates and risk | Weekend and year-boundary calculations, due today, late and at-risk orders, date overrides |
| Stage changes | One-step advance, hold/resume from each eligible stage, missing reasons, invalid state and request validation |
| History and persistence | Timeline ordering, repeatable seed, stale-version conflict and rollback when the audit insert fails |
| Sample and worklist | Initial counts and warnings, sample order ranks, tie-breaks, capacity and promotion after delivery |
| Customer tracking | Normalised lookup, matching both fields, generic errors and the exact public JSON shape |

Run `node scripts/test.mjs` from the root to rerun tests, both TypeScript checks and production builds, and client ESLint. To run only tests for one app, use `npm --prefix client test` or `npm --prefix server test`.

## Learning a new tool

**New tool.** TypeScript was new to me. The code uses typed data contracts and a discriminated union. The [action type](server/src/types/actions.ts) lets TypeScript narrow the request based on `action` and makes `reason` available in the `HOLD` branch. The [staff response types](server/src/types/staff.ts) model the shape of API data and express an absent requested date as `string | null`. The code uses type aliases for these contracts.

**Compile time and runtime.** TypeScript checks typed code during development and build. Incoming JSON still needs [Zod validation](server/src/validators/orderValidator.ts), which checks the action, numeric version, operator and hold reason before the service receives the request. The Prisma schema defines the order-to-history relation, and the service uses a transaction to keep a stage change and its audit entry consistent.

**How I learned it.** [Ashish to add the resources or examples he actually used and one concrete practice step.]

**What confused me.** [Ashish to describe one real point of confusion and how he worked through it.]

A small practice change is to edit the customer-facing pause message in [the tracking service](server/src/services/trackingService.ts) and update the expected progress text in [the tracking tests](server/tests/tracking.test.ts). Service targets live in [businessDays.ts](server/src/utils/businessDays.ts), and worklist capacity lives in [priority.ts](server/src/utils/priority.ts). Changing either requires updating the corresponding test expectations. See the [handoff](HANDOFF.md) for the walkthrough.

## AI usage and ownership

ChatGPT helped me interpret the assessment and plan the work. Codex helped implement and test the application and ran the automated verification reported here. I asked to replace the earlier root npm workspace with independent React and Express apps because I was more comfortable maintaining them separately. I also requested the MVC-style backend organisation. Git commit `57e7413` records the removal of the root workspace.

I checked the supplied data and confirmed that it contains 12 total orders. [Ashish to add any other checks he personally performed and their findings.]

## Limitations and future improvements

- Staff access needs authentication and role-based authorisation for public use. A public tracking endpoint would also benefit from rate limits.
- A follow-up date or an indication that a hold is actionable could keep blocked orders from occupying a worklist slot repeatedly.
- The calendar uses weekdays and leaves out holiday configuration. A deployed system could use service-specific calendars.
- SQLite provides local file-backed storage. A shared deployment would need an operational database plan covering access, backups and the expected write load.
- Customers can check progress through the tracking page. Status-change notifications are a possible follow-up.

**Development time.** [Ashish to add his actual time spent.]

## Demo video

**3–5 minute demonstration.** [Ashish to add the shareable video URL.] The 4-minute 30-second local export is in `Presentation/PaperTrail.mp4` in the working copy. See the [walkthrough outline](HANDOFF.md#four-minute-recording-outline) for the demo sequence.

## Author

**Ashish Gautam**

B.Tech, Computer Science and Engineering

Motilal Nehru National Institute of Technology Allahabad
