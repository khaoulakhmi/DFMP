-- AlterTable
ALTER TABLE "Market" ADD COLUMN     "endDate" TIMESTAMP(3),
ADD COLUMN     "predecessorMarketId" INTEGER,
ADD COLUMN     "startDate" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "MarketRenewal" (
    "id" SERIAL NOT NULL,
    "marketId" INTEGER NOT NULL,
    "previousEndDate" TIMESTAMP(3) NOT NULL,
    "newEndDate" TIMESTAMP(3) NOT NULL,
    "extensionMonths" INTEGER,
    "reference" TEXT,
    "decisionDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarketRenewal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MarketRenewal_marketId_idx" ON "MarketRenewal"("marketId");

-- CreateIndex
CREATE UNIQUE INDEX "Market_predecessorMarketId_key" ON "Market"("predecessorMarketId");

-- AddForeignKey
ALTER TABLE "Market" ADD CONSTRAINT "Market_predecessorMarketId_fkey" FOREIGN KEY ("predecessorMarketId") REFERENCES "Market"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketRenewal" ADD CONSTRAINT "MarketRenewal_marketId_fkey" FOREIGN KEY ("marketId") REFERENCES "Market"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Integrity rules Prisma cannot express (checked by the database itself).
-- Additive: existing markets have both dates NULL, which satisfies every check.
ALTER TABLE "Market" ADD CONSTRAINT "Market_contract_period_complete_check"
    CHECK (("startDate" IS NULL) = ("endDate" IS NULL));

ALTER TABLE "Market" ADD CONSTRAINT "Market_contract_period_order_check"
    CHECK ("startDate" IS NULL OR "endDate" > "startDate");

ALTER TABLE "Market" ADD CONSTRAINT "Market_not_own_predecessor_check"
    CHECK ("predecessorMarketId" IS NULL OR "predecessorMarketId" <> "id");

ALTER TABLE "MarketRenewal" ADD CONSTRAINT "MarketRenewal_extends_end_date_check"
    CHECK ("newEndDate" > "previousEndDate");

ALTER TABLE "MarketRenewal" ADD CONSTRAINT "MarketRenewal_extension_months_check"
    CHECK ("extensionMonths" IS NULL OR "extensionMonths" > 0);
