# PaperTrail handoff

## TypeScript walkthrough

- [server/src/types/actions.ts](server/src/types/actions.ts) defines a discriminated union. Every action has an operator and a version. Only the `HOLD` branch has a reason. Checking `command.action === 'HOLD'` lets TypeScript narrow the union and read `command.reason` safely.
- [server/src/types/staff.ts](server/src/types/staff.ts) models missing values explicitly. A customer can have no requested date, so `neededBy` is `string | null`. A legacy hold can also have a null reason. Strict mode asks the code to handle both cases before using the value.
- [server/src/validators/orderValidator.ts](server/src/validators/orderValidator.ts) validates actual HTTP JSON with strict Zod schemas. TypeScript types are erased at runtime. Zod checks the action, trims text, validates the version, and rejects fields outside the corresponding schema.
- In [server/src/services/orderActions.ts](server/src/services/orderActions.ts), a Prisma transaction reads the saved order, checks the version and allowed transition, updates the order with a version condition, and writes the audit row. The stale-write and database-trigger tests in [server/tests/order-actions.test.ts](server/tests/order-actions.test.ts) exercise the conflict and rollback paths.

**Practice change.** Change the customer-facing pause message in [server/src/services/trackingService.ts](server/src/services/trackingService.ts). Update the matching assertions for PT-1004 and PT-1009 in [server/tests/tracking.test.ts](server/tests/tracking.test.ts), then run `npm test -- tests/tracking.test.ts` from `server/`.

To change a service target, update `serviceTargets` in [server/src/utils/businessDays.ts](server/src/utils/businessDays.ts) and revisit the service-target and sample-list expectations. To change capacity, edit `WORKLIST_LIMIT` in [server/src/utils/priority.ts](server/src/utils/priority.ts) and update the default-size and sample-ranking expectations.

## Four-minute recording outline

| Time | Demonstration |
| --- | --- |
| 0:00–0:45 | Open `/` on a fresh database. Show Monday 11 January 2027 and the six summary counts (12, 11, 4, 4, 2, 1). Choose **On hold** in Stage and **Late** in Risk. Only PT-1009 remains. Point out its missing hold reason. |
| 0:45–1:25 | Open `/worklist`. PT-1011 ranks ninth because the customer needs it by 14 January and the service target is 22 January. Show the explanation and the two Priya references. |
| 1:25–2:35 | In Orders, search **PT-1003**, open its details, enter operator **Ashish** and hold reason **Need a clearer scan**, and save. Reload, then choose **Resume Received**. Show both entries and the actual UTC audit times. |
| 2:35–3:20 | Open `/track` with DevTools Network open. Enter **PT-1004** and **lucas.pereira@example.com**. Show the generic pause message. In the response preview for `POST /api/track`, point to the five public fields and confirm the internal passport note is absent. |
| 3:20–4:05 | Open [server/src/services/orderActions.ts](server/src/services/orderActions.ts) and [server/tests/order-actions.test.ts](server/tests/order-actions.test.ts). Walk through the version condition and the rollback test. Close by explaining the local staff-access limitation. |

## Contribution and applicant notes

Codex implemented the application and tests, ran automated checks, authored the documentation, and made incremental local commits. The supplied planning notes describe replacing an earlier AI suggestion of Next.js with React/Vite and Express because Express was already familiar. During implementation, the initial automated setup relied on the Prisma schema engine to create the SQLite file. A Windows reproduction showed that migrating a pre-created empty file worked, so development and test startup now create the file without truncating it before Prisma deploys migrations.

**Applicant input before submitting** · Add your own account of what you learned, what you reviewed or changed personally, and time spent if the assessment asks for it. Record the demo yourself and supply its real link. Automated checks are Codex's verification. The recording outline is a script to follow.
