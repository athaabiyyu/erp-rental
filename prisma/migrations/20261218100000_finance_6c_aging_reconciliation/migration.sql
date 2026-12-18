-- Add nullable due dates so legacy UTANG records remain valid.
ALTER TABLE "CostItem" ADD COLUMN "dueDate" DATE;

-- CreateEnum
CREATE TYPE "ReconciliationSourceType" AS ENUM ('PAYMENT', 'COST_ITEM', 'EXPENSE', 'CASH_TRANSACTION');

-- CreateTable
CREATE TABLE "BankReconciliation" (
    "id" TEXT NOT NULL,
    "bankAccountId" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "statementBalance" BIGINT NOT NULL,
    "systemBalance" BIGINT NOT NULL,
    "difference" BIGINT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankReconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankReconciliationMatch" (
    "id" TEXT NOT NULL,
    "reconciliationId" TEXT NOT NULL,
    "sourceType" "ReconciliationSourceType" NOT NULL,
    "sourceId" TEXT NOT NULL,
    "transactionDate" DATE NOT NULL,
    "direction" "CashTransactionDirection" NOT NULL,
    "amount" BIGINT NOT NULL,
    "description" TEXT NOT NULL,
    "unmatchedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankReconciliationMatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CostItem_status_dueDate_idx" ON "CostItem"("status", "dueDate");

-- CreateIndex
CREATE INDEX "BankReconciliation_bankAccountId_periodEnd_idx" ON "BankReconciliation"("bankAccountId", "periodEnd");

-- CreateIndex
CREATE INDEX "BankReconciliationMatch_reconciliationId_idx" ON "BankReconciliationMatch"("reconciliationId");

-- CreateIndex
CREATE INDEX "BankReconciliationMatch_sourceType_sourceId_idx" ON "BankReconciliationMatch"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "BankReconciliationMatch_unmatchedAt_idx" ON "BankReconciliationMatch"("unmatchedAt");

-- Prevent a ledger transaction from being actively matched more than once.
CREATE UNIQUE INDEX "BankReconciliationMatch_active_source_key"
ON "BankReconciliationMatch"("sourceType", "sourceId")
WHERE "unmatchedAt" IS NULL;

-- AddForeignKey
ALTER TABLE "BankReconciliation" ADD CONSTRAINT "BankReconciliation_bankAccountId_fkey"
FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankReconciliationMatch" ADD CONSTRAINT "BankReconciliationMatch_reconciliationId_fkey"
FOREIGN KEY ("reconciliationId") REFERENCES "BankReconciliation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
