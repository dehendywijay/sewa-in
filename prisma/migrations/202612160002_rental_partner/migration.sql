BEGIN;

CREATE TABLE "RentalUnitService" (
  "id" TEXT NOT NULL,
  "rentalUnitId" TEXT NOT NULL,
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "note" TEXT,
  "releasedAt" TIMESTAMPTZ(3),
  CONSTRAINT "RentalUnitService_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RentalUnitService_dates_check" CHECK ("startDate" <= "endDate"),
  CONSTRAINT "RentalUnitService_rentalUnitId_fkey"
    FOREIGN KEY ("rentalUnitId") REFERENCES "RentalUnit"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "RentalUnitService_schedule_idx" ON "RentalUnitService" ("rentalUnitId", "releasedAt", "startDate", "endDate");

ALTER TABLE "RentalOrder"
  ADD COLUMN "handedOverAt" TIMESTAMPTZ(3),
  ADD COLUMN "returnedAt" TIMESTAMPTZ(3);

COMMIT;
