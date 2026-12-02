/*
  Warnings:

  - You are about to drop the column `evaluationPrice` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `lotId` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `providerPrice` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `quantityMax` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `quantityMin` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `unitPrice` on the `Product` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Product" DROP CONSTRAINT "Product_lotId_fkey";

-- DropIndex
DROP INDEX "Product_lotId_idx";

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "evaluationPrice",
DROP COLUMN "lotId",
DROP COLUMN "providerPrice",
DROP COLUMN "quantityMax",
DROP COLUMN "quantityMin",
DROP COLUMN "unitPrice";

-- CreateTable
CREATE TABLE "LotItem" (
    "id" SERIAL NOT NULL,
    "lotId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "quantityMin" INTEGER NOT NULL,
    "quantityMax" INTEGER NOT NULL,
    "evaluationPrice" DECIMAL(20,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LotItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LotItem_productId_idx" ON "LotItem"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "LotItem_lotId_productId_key" ON "LotItem"("lotId", "productId");

-- AddForeignKey
ALTER TABLE "LotItem" ADD CONSTRAINT "LotItem_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "Lot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotItem" ADD CONSTRAINT "LotItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
