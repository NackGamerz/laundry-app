-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "billedQuantity" DECIMAL(10,2);

-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "minQuantity" DECIMAL(10,2) NOT NULL DEFAULT 0;
