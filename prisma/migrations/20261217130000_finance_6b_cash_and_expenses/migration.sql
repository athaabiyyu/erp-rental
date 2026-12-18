-- CreateEnum
CREATE TYPE "CashTransactionDirection" AS ENUM ('MASUK', 'KELUAR');

-- CreateEnum
CREATE TYPE "ExpenseCategory" AS ENUM ('OPERASIONAL', 'ADMINISTRASI', 'UTILITAS', 'PEMASARAN', 'PAJAK', 'TRANSPORTASI', 'LAINNYA');

-- CreateTable
CREATE TABLE "Expense" (
    "id" TEXT NOT NULL,
    "category" "ExpenseCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "expenseDate" DATE NOT NULL,
    "bankAccountId" TEXT NOT NULL,
    "notes" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CashTransaction" (
    "id" TEXT NOT NULL,
    "transferId" TEXT NOT NULL,
    "direction" "CashTransactionDirection" NOT NULL,
    "amount" BIGINT NOT NULL,
    "transactionDate" DATE NOT NULL,
    "bankAccountId" TEXT NOT NULL,
    "counterpartAccountId" TEXT NOT NULL,
    "notes" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CashTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Expense_bankAccountId_expenseDate_idx" ON "Expense"("bankAccountId", "expenseDate");

-- CreateIndex
CREATE INDEX "Expense_category_idx" ON "Expense"("category");

-- CreateIndex
CREATE INDEX "Expense_deletedAt_idx" ON "Expense"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CashTransaction_transferId_direction_key" ON "CashTransaction"("transferId", "direction");

-- CreateIndex
CREATE INDEX "CashTransaction_bankAccountId_transactionDate_idx" ON "CashTransaction"("bankAccountId", "transactionDate");

-- CreateIndex
CREATE INDEX "CashTransaction_deletedAt_idx" ON "CashTransaction"("deletedAt");

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashTransaction" ADD CONSTRAINT "CashTransaction_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashTransaction" ADD CONSTRAINT "CashTransaction_counterpartAccountId_fkey" FOREIGN KEY ("counterpartAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
