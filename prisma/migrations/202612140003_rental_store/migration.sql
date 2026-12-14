BEGIN;

CREATE TABLE "RentalStore" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "location" TEXT,
  "description" TEXT,
  "openingHours" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "RentalStore_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RentalStore_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "RentalStore_ownerId_key" ON "RentalStore" ("ownerId");
CREATE UNIQUE INDEX "RentalStore_id_ownerId_key" ON "RentalStore" ("id", "ownerId");
ALTER TABLE "RentalStore" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "RentalItem" ADD COLUMN "storeId" TEXT;

INSERT INTO "RentalStore" ("id", "ownerId", "name", "updatedAt")
SELECT gen_random_uuid()::text, u."id", 'Toko ' || u."name", CURRENT_TIMESTAMP
FROM "User" AS u
WHERE EXISTS (SELECT 1 FROM "RentalItem" AS i WHERE i."ownerId" = u."id");

UPDATE "RentalItem" AS i
SET "storeId" = s."id"
FROM "RentalStore" AS s
WHERE s."ownerId" = i."ownerId";

ALTER TABLE "RentalItem" ALTER COLUMN "storeId" SET NOT NULL;
CREATE INDEX "RentalItem_storeId_deletedAt_createdAt_idx" ON "RentalItem" ("storeId", "deletedAt", "createdAt");
ALTER TABLE "RentalItem" ADD CONSTRAINT "RentalItem_storeId_ownerId_fkey"
  FOREIGN KEY ("storeId", "ownerId") REFERENCES "RentalStore" ("id", "ownerId") ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
