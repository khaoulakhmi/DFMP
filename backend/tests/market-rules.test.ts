/**
 * Unit tests for the Market -> Lot -> Cahier de Charge rule.
 * No database: the transaction client is replaced by small fakes.
 *
 *   npm run test:market-rules
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { AppError } from "../src/utils/AppError";
import {
    assertLotHasSpecification,
    assertLotsHaveNoMarkets,
    LOT_SPECIFICATION_REQUIRED,
    MARKET_LOT_WITHOUT_SPECIFICATION,
} from "../src/modules/market/market.rules";

type FakeLot = { id: number; specifications: { id: number } | null };

const lotReader = (lots: FakeLot[]) => ({
    lot: {
        findUnique: async ({ where }: { where: { id: number } }) =>
            lots.find(lot => lot.id === where.id) ?? null,
    },
}) as unknown as Parameters<typeof assertLotHasSpecification>[0];

const marketReader = (marketLotIds: number[]) => ({
    market: {
        count: async ({ where }: { where: { lotId: { in: number[] } } }) =>
            marketLotIds.filter(lotId => where.lotId.in.includes(lotId)).length,
    },
}) as unknown as Parameters<typeof assertLotsHaveNoMarkets>[0];

const rejectsWith = (promise: Promise<unknown>, statusCode: number, code: string) =>
    assert.rejects(promise, (error: unknown) => {
        assert.ok(error instanceof AppError, "throws an AppError");
        assert.equal(error.statusCode, statusCode);
        assert.equal(error.code, code);
        return true;
    });

describe("assertLotHasSpecification (market create / lot change)", () => {
    const tx = lotReader([
        { id: 1, specifications: { id: 10 } },
        { id: 2, specifications: null },
    ]);

    test("accepts a lot that has a Cahier de Charge", async () => {
        await assert.doesNotReject(assertLotHasSpecification(tx, 1));
    });

    test("rejects a lot without a Cahier de Charge with 409", async () => {
        await rejectsWith(assertLotHasSpecification(tx, 2), 409, MARKET_LOT_WITHOUT_SPECIFICATION);
    });

    test("rejects a nonexistent lot with 400 INVALID_REFERENCE", async () => {
        await rejectsWith(assertLotHasSpecification(tx, 999), 400, "INVALID_REFERENCE");
    });
});

describe("assertLotsHaveNoMarkets (removing a lot's Cahier de Charge)", () => {
    const tx = marketReader([5, 5, 7]);

    test("rejects when a detached lot has markets", async () => {
        await rejectsWith(assertLotsHaveNoMarkets(tx, [4, 5]), 409, LOT_SPECIFICATION_REQUIRED);
    });

    test("allows lots without markets", async () => {
        await assert.doesNotReject(assertLotsHaveNoMarkets(tx, [4, 6]));
    });

    test("does nothing for an empty list", async () => {
        await assert.doesNotReject(assertLotsHaveNoMarkets(tx, []));
    });
});
