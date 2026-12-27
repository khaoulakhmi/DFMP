import type { Prisma } from "../../generated/prisma/client";
import { conflictError, invalidReferenceError } from "../../utils/AppError";

/**
 * Business rule: Market -> Lot -> Cahier de Charge (Specifications).
 * A Market may only belong to a Lot that has an existing Cahier de Charge,
 * and a Lot that has Markets may not lose its Cahier de Charge.
 *
 * Call these inside the same serializable transaction as the write they
 * protect, so concurrent requests cannot slip past the check.
 * A Market may only belong to a Lot whose Cahier de Charge is ATTRIBUTED
 * (a provider accepted it), and a Lot that has Markets may not lose its Cahier de Charge.
 */

type LotReader = Pick<Prisma.TransactionClient, "lot">;
type MarketReader = Pick<Prisma.TransactionClient, "market">;

export const MARKET_LOT_WITHOUT_SPECIFICATION =
    "MARKET_LOT_WITHOUT_SPECIFICATION";
export const LOT_SPECIFICATION_REQUIRED = "LOT_SPECIFICATION_REQUIRED";
export const MARKET_SPECIFICATION_NOT_ATTRIBUTED =
    "MARKET_SPECIFICATION_NOT_ATTRIBUTED";

export const marketSpecificationNotAttributedError = () =>
    conflictError(
        MARKET_SPECIFICATION_NOT_ATTRIBUTED,
        "A market can only be created once the Cahier de Charge is attributed",
    );
export const marketLotWithoutSpecificationError = () =>
    conflictError(
        MARKET_LOT_WITHOUT_SPECIFICATION,
        "Cannot create a Market without an associated Cahier de Charge",
    );

export const lotSpecificationRequiredError = () =>
    conflictError(
        LOT_SPECIFICATION_REQUIRED,
        "Cannot remove the Cahier de Charge of a Lot that has Markets",
    );

// The Lot must exist and be linked to an existing Cahier de Charge.
export const assertLotHasSpecification = async (
    tx: LotReader,
    lotId: number,
) => {
    const lot = await tx.lot.findUnique({
        where: { id: lotId },
        select: {
            id: true,
            // Selecting the relation (not only the FK) proves the record exists.
            specifications: { select: { id: true, status: true } },
        },
    });

    if (!lot) {
        throw invalidReferenceError();
    }

    if (!lot.specifications) {
        throw marketLotWithoutSpecificationError();
    }
    if (lot.specifications.status !== "ATTRIBUTED") {
        throw marketSpecificationNotAttributedError();
    }
};

// None of these Lots may have Markets, because they are about to lose their Cahier de Charge.
export const assertLotsHaveNoMarkets = async (
    tx: MarketReader,
    lotIds: number[],
) => {
    if (lotIds.length === 0) return;

    const markets = await tx.market.count({
        where: { lotId: { in: lotIds } },
    });

    if (markets > 0) {
        throw lotSpecificationRequiredError();
    }
};
