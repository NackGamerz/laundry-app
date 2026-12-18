-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "voidedAt" TIMESTAMP(3),
ADD COLUMN     "voidedBy" INTEGER;
