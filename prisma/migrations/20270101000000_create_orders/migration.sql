CREATE TABLE "Order" (
    "reference" TEXT NOT NULL PRIMARY KEY,
    "customerName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "receivedOn" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "stageSince" TEXT NOT NULL,
    "neededBy" TEXT,
    "heldFrom" TEXT,
    "holdReason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE "OrderHistory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "reference" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "previousStage" TEXT NOT NULL,
    "nextStage" TEXT NOT NULL,
    "reason" TEXT,
    "operator" TEXT NOT NULL,
    "occurredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OrderHistory_reference_fkey" FOREIGN KEY ("reference") REFERENCES "Order" ("reference") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "OrderHistory_reference_occurredAt_id_idx" ON "OrderHistory"("reference", "occurredAt", "id");
