-- CreateEnum
CREATE TYPE "CostCategory" AS ENUM ('BBM', 'TOL', 'PARKIR', 'DRIVER', 'PENGINAPAN', 'MAKAN', 'TIKET_AKTIVITAS', 'VENDOR', 'LAINNYA');

-- CreateEnum
CREATE TYPE "CostStatus" AS ENUM ('LUNAS', 'UTANG');

-- CreateTable
CREATE TABLE "CostItem" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "category" "CostCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "costDate" DATE NOT NULL,
    "vendorId" TEXT,
    "status" "CostStatus" NOT NULL,
    "paidDate" DATE,
    "bankAccountId" TEXT,
    "notes" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CostItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CostItem_bookingId_idx" ON "CostItem"("bookingId");

-- CreateIndex
CREATE INDEX "CostItem_vendorId_idx" ON "CostItem"("vendorId");

-- CreateIndex
CREATE INDEX "CostItem_status_idx" ON "CostItem"("status");

-- AddForeignKey
ALTER TABLE "CostItem" ADD CONSTRAINT "CostItem_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostItem" ADD CONSTRAINT "CostItem_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostItem" ADD CONSTRAINT "CostItem_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
