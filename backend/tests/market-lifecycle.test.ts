/**
 * Unit tests for the derived contract lifecycle and renewal / replacement rules.
 * No database or API needed.
 *
 *   npm run test:market-lifecycle
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { AppError } from "../src/utils/AppError";
import {
    addMonths,
    assertCanRenew,
    assertCanReplace,
    computeLifecycle,
    type LifecycleInput,
} from "../src/modules/market/market.lifecycle";

const today = new Date("2026-11-18T10:00:00Z");
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

const market = (overrides: Partial<LifecycleInput> = {}): LifecycleInput => ({
    status: "APPROVED",
    startDate: day("2025-01-01"),
    endDate: day("2030-01-01"),
    successor: null,
    _count: { renewals: 0 },
    ...overrides,
});

const throwsCode = (fn: () => void, code: string) =>
    assert.throws(fn, (error: unknown) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.code, code);
        return true;
    });

describe("addMonths", () => {
    test("adds calendar months", () => {
        assert.equal(addMonths(day("2030-01-01"), 24).toISOString(), "2032-01-01T00:00:00.000Z");
    });

    test("clamps to the last day of a shorter month", () => {
        assert.equal(addMonths(day("2030-01-31"), 1).toISOString(), "2030-02-28T00:00:00.000Z");
        assert.equal(addMonths(day("2027-12-31"), 2).toISOString(), "2028-02-29T00:00:00.000Z");
    });
});

describe("computeLifecycle", () => {
    const statusOf = (overrides: Partial<LifecycleInput>) => computeLifecycle(market(overrides), today).status;

    test("follows the approval status before approval", () => {
        assert.equal(statusOf({ status: "PENDING" }), "PENDING_APPROVAL");
        assert.equal(statusOf({ status: "REJECTED" }), "REJECTED");
    });

    test("follows the contract period once approved", () => {
        assert.equal(statusOf({}), "ACTIVE");
        assert.equal(statusOf({ startDate: day("2027-01-01") }), "UPCOMING");
        assert.equal(statusOf({ endDate: day("2027-02-16") }), "EXPIRING"); // 90 days left
        assert.equal(statusOf({ endDate: day("2027-02-17") }), "ACTIVE"); // 91 days left
        assert.equal(statusOf({ endDate: day("2026-11-18") }), "EXPIRING"); // last day
        assert.equal(statusOf({ endDate: day("2026-11-17") }), "EXPIRED");
        assert.equal(statusOf({ startDate: null, endDate: null }), "PERIOD_NOT_SET");
    });

    test("a replacement wins over every other state", () => {
        assert.equal(statusOf({ successor: { id: 9 } }), "REPLACED");
        assert.equal(statusOf({ status: "REJECTED", successor: { id: 9 } }), "REPLACED");
    });

    test("reports renewals, remaining days and allowed actions", () => {
        const lifecycle = computeLifecycle(market({ _count: { renewals: 2 }, endDate: day("2026-12-18") }), today);
        assert.equal(lifecycle.renewalCount, 2);
        assert.equal(lifecycle.daysRemaining, 30);
        assert.equal(lifecycle.canRenew, true);
        assert.equal(lifecycle.canReplace, true);
        assert.equal(lifecycle.canSetContractPeriod, false);
    });
});

describe("assertCanRenew", () => {
    test("allows an approved, running, not replaced deal", () => {
        assert.doesNotThrow(() => assertCanRenew(market(), today));
    });

    test("rejects pending and rejected deals", () => {
        throwsCode(() => assertCanRenew(market({ status: "PENDING" }), today), "MARKET_NOT_RENEWABLE");
        throwsCode(() => assertCanRenew(market({ status: "REJECTED" }), today), "MARKET_NOT_RENEWABLE");
    });

    test("rejects replaced, expired and period-less deals", () => {
        throwsCode(() => assertCanRenew(market({ successor: { id: 2 } }), today), "MARKET_ALREADY_REPLACED");
        throwsCode(() => assertCanRenew(market({ endDate: day("2026-11-17") }), today), "MARKET_EXPIRED");
        throwsCode(() => assertCanRenew(market({ startDate: null, endDate: null }), today), "MARKET_CONTRACT_PERIOD_MISSING");
    });
});

describe("assertCanReplace", () => {
    test("allows approved (even expired) and rejected deals", () => {
        assert.doesNotThrow(() => assertCanReplace(market()));
        assert.doesNotThrow(() => assertCanReplace(market({ endDate: day("2020-01-01"), startDate: day("2019-01-01") })));
        assert.doesNotThrow(() => assertCanReplace(market({ status: "REJECTED", startDate: null, endDate: null })));
    });

    test("rejects pending, already replaced and period-less approved deals", () => {
        throwsCode(() => assertCanReplace(market({ status: "PENDING" })), "MARKET_NOT_REPLACEABLE");
        throwsCode(() => assertCanReplace(market({ successor: { id: 3 } })), "MARKET_ALREADY_REPLACED");
        throwsCode(() => assertCanReplace(market({ startDate: null, endDate: null })), "MARKET_CONTRACT_PERIOD_MISSING");
    });
});
