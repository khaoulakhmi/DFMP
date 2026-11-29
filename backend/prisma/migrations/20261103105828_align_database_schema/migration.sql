/*
  Warnings:

  - You are about to alter the column `amount` on the `Invoice` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(20,2)`.
  - You are about to alter the column `unitPrice` on the `Product` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(20,2)`.
  - You are about to alter the column `evaluationPrice` on the `Product` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(20,2)`.
  - You are about to alter the column `providerPrice` on the `Product` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(20,2)`.
  - You are about to alter the column `minAmount` on the `Specifications` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(20,2)`.
  - You are about to alter the column `maxAmount` on the `Specifications` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(20,2)`.

*/
-- DropForeignKey
ALTER TABLE "Lot" DROP CONSTRAINT "Lot_specificationsId_fkey";

-- DropForeignKey
ALTER TABLE "Product" DROP CONSTRAINT "Product_lotId_fkey";

-- AlterTable
ALTER TABLE "Invoice" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(20,2);

-- AlterTable
ALTER TABLE "Product" ALTER COLUMN "unitPrice" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "evaluationPrice" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "providerPrice" SET DATA TYPE DECIMAL(20,2);

-- AlterTable
ALTER TABLE "Provider" ALTER COLUMN "bankAccountNumber" SET DATA TYPE TEXT,
ALTER COLUMN "NIF" SET DATA TYPE TEXT,
ALTER COLUMN "NIS" SET DATA TYPE TEXT,
ALTER COLUMN "commercialRegisterNumber" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "Specifications" ALTER COLUMN "minAmount" SET DATA TYPE DECIMAL(20,2),
ALTER COLUMN "maxAmount" SET DATA TYPE DECIMAL(20,2);

-- CreateIndex
CREATE INDEX "Invoice_providerId_idx" ON "Invoice"("providerId");

-- CreateIndex
CREATE INDEX "Invoice_marketId_idx" ON "Invoice"("marketId");

-- CreateIndex
CREATE INDEX "Lot_designationId_idx" ON "Lot"("designationId");

-- CreateIndex
CREATE INDEX "Lot_specificationsId_idx" ON "Lot"("specificationsId");

-- CreateIndex
CREATE INDEX "Market_providerId_idx" ON "Market"("providerId");

-- CreateIndex
CREATE INDEX "Market_lotId_idx" ON "Market"("lotId");

-- CreateIndex
CREATE INDEX "Product_designationId_idx" ON "Product"("designationId");

-- CreateIndex
CREATE INDEX "Product_lotId_idx" ON "Product"("lotId");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- CreateIndex
CREATE INDEX "Restaurant_residenceId_idx" ON "Restaurant"("residenceId");

-- CreateIndex
CREATE INDEX "Specifications_designationId_idx" ON "Specifications"("designationId");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "Lot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lot" ADD CONSTRAINT "Lot_specificationsId_fkey" FOREIGN KEY ("specificationsId") REFERENCES "Specifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
