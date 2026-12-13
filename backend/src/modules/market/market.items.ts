import { Prisma } from "../../generated/prisma/client";
import type { TVA } from "../../generated/prisma/enums";
import { AppError, conflictError, notFoundError } from "../../utils/AppError";
import { runSerializableTransaction } from "../../utils/transaction";
import type { SetMarketItemsDTO } from "./market.validation";

const TVA_RATES: Record<TVA, Prisma.Decimal> = {
    ZERO: new Prisma.Decimal(0),
    NINE: new Prisma.Decimal("0.09"),
    NINETEEN: new Prisma.Decimal("0.19"),
};

const badRequest = (code: string, message: string) =>
    new AppError({ statusCode: 400, code, message });

// Replace the whole price list of a PENDING market.
export const setMarketItems = async (
    marketId: number,
    data: SetMarketItemsDTO,
) => {
    return runSerializableTransaction(async (tx) => {
        const market = await tx.market.findUnique({
            where: { id: marketId },
            select: { status: true, lotId: true },
        });
        if (!market) throw notFoundError("Market");

        // Same rule as editing a market: once approved, the contract is signed.
        if (market.status !== "PENDING") {
            throw conflictError(
                "MARKET_NOT_EDITABLE",
                "Only a pending market's prices can be changed",
            );
        }

        const ids = data.items.map((item) => item.lotItemId);
        if (new Set(ids).size !== ids.length) {
            throw badRequest(
                "DUPLICATE_LOT_ITEM",
                "Each lot line can only have one price",
            );
        }

        // Every priced line must belong to the market's own lot.
        const ownLines = await tx.lotItem.count({
            where: { id: { in: ids }, lotId: market.lotId },
        });
        if (ownLines !== ids.length) {
            throw badRequest(
                "LOT_ITEM_NOT_IN_MARKET_LOT",
                "A price refers to a line that is not in this market's lot",
            );
        }

        await tx.marketItem.deleteMany({ where: { marketId } });
        await tx.marketItem.createMany({
            data: data.items.map((item) => ({
                marketId,
                lotItemId: item.lotItemId,
                unitPrice: item.unitPrice,
            })),
        });

        return tx.marketItem.findMany({
            where: { marketId },
            include: { lotItem: { include: { product: true } } },
            orderBy: { lotItemId: "asc" },
        });
    });
};

type PricedLine = {
    unitPrice: Prisma.Decimal;
    lotItem: {
        quantityMin: number;
        quantityMax: number;
        product: { tva: TVA };
    };
};

// Min/max amounts of the market, HT and TTC, from its prices and the lot's quantities.
export const computeMarketAmounts = (items: PricedLine[]) => {
    let minHT = new Prisma.Decimal(0);
    let maxHT = new Prisma.Decimal(0);
    let minTTC = new Prisma.Decimal(0);
    let maxTTC = new Prisma.Decimal(0);

    for (const { unitPrice, lotItem } of items) {
        const rate = TVA_RATES[lotItem.product.tva].plus(1);
        const lineMin = unitPrice.mul(lotItem.quantityMin);
        const lineMax = unitPrice.mul(lotItem.quantityMax);
        minHT = minHT.plus(lineMin);
        maxHT = maxHT.plus(lineMax);
        minTTC = minTTC.plus(lineMin.mul(rate));
        maxTTC = maxTTC.plus(lineMax.mul(rate));
    }

    return {
        minHT: minHT.toFixed(2),
        maxHT: maxHT.toFixed(2),
        minTTC: minTTC.toFixed(2),
        maxTTC: maxTTC.toFixed(2),
    };
};
