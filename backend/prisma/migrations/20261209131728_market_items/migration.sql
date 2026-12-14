-- CreateTable
CREATE TABLE "MarketItem" (
    "id" SERIAL NOT NULL,
    "marketId" INTEGER NOT NULL,
    "lotItemId" INTEGER NOT NULL,
    "unitPrice" DECIMAL(20,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarketItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MarketItem_lotItemId_idx" ON "MarketItem"("lotItemId");

-- CreateIndex
CREATE UNIQUE INDEX "MarketItem_marketId_lotItemId_key" ON "MarketItem"("marketId", "lotItemId");

-- AddForeignKey
ALTER TABLE "MarketItem" ADD CONSTRAINT "MarketItem_marketId_fkey" FOREIGN KEY ("marketId") REFERENCES "Market"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketItem" ADD CONSTRAINT "MarketItem_lotItemId_fkey" FOREIGN KEY ("lotItemId") REFERENCES "LotItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
