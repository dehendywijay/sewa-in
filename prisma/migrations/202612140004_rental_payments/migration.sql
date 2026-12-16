BEGIN;

ALTER TYPE "RentalOrderStatus" ADD VALUE 'PAID';
ALTER TYPE "RentalOrderStatus" ADD VALUE 'IN_RENTAL';
ALTER TYPE "RentalOrderStatus" ADD VALUE 'COMPLETED';
ALTER TYPE "RentalOrderStatus" ADD VALUE 'EXPIRED';
ALTER TYPE "RentalOrderStatus" ADD VALUE 'PAYMENT_FAILED';
ALTER TYPE "RentalOrderStatus" ADD VALUE 'PAYMENT_REVIEW';

ALTER TABLE "RentalOrder"
  ADD COLUMN "paymentUrl" TEXT,
  ADD COLUMN "paymentTransactionId" TEXT,
  ADD COLUMN "paidAt" TIMESTAMPTZ(3);

CREATE UNIQUE INDEX "RentalOrder_paymentTransactionId_key" ON "RentalOrder" ("paymentTransactionId");

COMMIT;
