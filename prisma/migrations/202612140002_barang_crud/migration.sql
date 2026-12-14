BEGIN;

CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

ALTER TABLE "User" ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'USER';
ALTER TABLE "RentalItem" ADD COLUMN "deletedAt" TIMESTAMPTZ(3);

CREATE INDEX "RentalItem_deletedAt_createdAt_idx" ON "RentalItem"("deletedAt", "createdAt");

COMMIT;
