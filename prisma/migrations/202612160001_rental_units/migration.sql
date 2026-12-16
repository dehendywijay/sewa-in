BEGIN;

CREATE TABLE "RentalUnit" (
  "id" TEXT NOT NULL,
  "rentalItemId" TEXT NOT NULL,
  "number" INTEGER NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "RentalUnit_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RentalUnit_rentalItemId_number_key" ON "RentalUnit" ("rentalItemId", "number");
CREATE UNIQUE INDEX "RentalUnit_id_rentalItemId_key" ON "RentalUnit" ("id", "rentalItemId");
CREATE INDEX "RentalUnit_rentalItemId_active_idx" ON "RentalUnit" ("rentalItemId", "active");

ALTER TABLE "RentalUnit" ADD CONSTRAINT "RentalUnit_rentalItemId_fkey"
  FOREIGN KEY ("rentalItemId") REFERENCES "RentalItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "RentalUnit" ("id", "rentalItemId", "number")
SELECT 'initial-unit-' || "id", "id", 1 FROM "RentalItem";

ALTER TABLE "RentalOrder" ADD COLUMN "rentalUnitId" TEXT;

UPDATE "RentalOrder" AS orders
SET "rentalUnitId" = units."id"
FROM "RentalUnit" AS units
WHERE units."rentalItemId" = orders."rentalItemId";

ALTER TABLE "RentalOrder" ALTER COLUMN "rentalUnitId" SET NOT NULL;
ALTER TABLE "RentalOrder" ADD CONSTRAINT "RentalOrder_rentalUnitId_rentalItemId_fkey"
  FOREIGN KEY ("rentalUnitId", "rentalItemId") REFERENCES "RentalUnit" ("id", "rentalItemId") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX "RentalOrder_unit_availability_idx"
  ON "RentalOrder" ("rentalUnitId", "status", "expiresAt", "startDate", "returnDate");

COMMIT;
