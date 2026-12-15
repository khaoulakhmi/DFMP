/*
  Warnings:

  - You are about to drop the column `pubArElecJournal` on the `Specifications` table. All the data in the column will be lost.
  - You are about to drop the column `pubArabicDate` on the `Specifications` table. All the data in the column will be lost.
  - You are about to drop the column `pubArabicJournal` on the `Specifications` table. All the data in the column will be lost.
  - You are about to drop the column `pubFrElecJournal` on the `Specifications` table. All the data in the column will be lost.
  - You are about to drop the column `pubFrenchDate` on the `Specifications` table. All the data in the column will be lost.
  - You are about to drop the column `pubFrenchJournal` on the `Specifications` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "SpecificationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'VALIDATED', 'ATTRIBUTED');

-- AlterTable
ALTER TABLE "Specifications" DROP COLUMN "pubArElecJournal",
DROP COLUMN "pubArabicDate",
DROP COLUMN "pubArabicJournal",
DROP COLUMN "pubFrElecJournal",
DROP COLUMN "pubFrenchDate",
DROP COLUMN "pubFrenchJournal",
ADD COLUMN     "status" "SpecificationStatus" NOT NULL DEFAULT 'DRAFT';

-- CreateTable
CREATE TABLE "SpecificationPublication" (
    "id" SERIAL NOT NULL,
    "specificationsId" INTEGER NOT NULL,
    "round" INTEGER NOT NULL,
    "arabicJournal" TEXT,
    "arabicDate" TIMESTAMP(3),
    "frenchJournal" TEXT,
    "frenchDate" TIMESTAMP(3),
    "arabicOnlineJournal" TEXT,
    "frenchOnlineJournal" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpecificationPublication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SpecificationPublication_specificationsId_round_key" ON "SpecificationPublication"("specificationsId", "round");

-- AddForeignKey
ALTER TABLE "SpecificationPublication" ADD CONSTRAINT "SpecificationPublication_specificationsId_fkey" FOREIGN KEY ("specificationsId") REFERENCES "Specifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
