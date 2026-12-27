/**
 * Integration tests for the Market lifecycle: contract period, renewal
 * (same provider) and replacement (new Market, other provider).
 *
 * Creates its own fixtures (prefixed DFMP-LIFECYCLE-<timestamp>), including a
 * temporary FINANCE user, and removes all of them afterwards.
 *
 *   API_URL=http://localhost:4000/api npm run test:market-renewal
 * Loads backend/.env and prefers DATABASE_URL_HOST over DATABASE_URL.
 */
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const API_URL = (process.env.API_URL ?? "http://localhost:4000/api").replace(/\/+$/, "");
const connectionString = process.env.DATABASE_URL_HOST || process.env.DATABASE_URL;
const secret = process.env.ACCESS_TOKEN_SECRET;
const frontendUrl = process.env.FRONTEND_URL;

if (!connectionString) throw new Error("Set DATABASE_URL_HOST or DATABASE_URL");
if (!secret) throw new Error("Set ACCESS_TOKEN_SECRET");
if (!frontendUrl) throw new Error("Set FRONTEND_URL");

const trustedOrigin = new URL(frontendUrl).origin;
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const prefix = `DFMP-LIFECYCLE-${Date.now()}`;

// ---- Dates relative to today, so the suite never goes stale ----------------
const DAY = 24 * 60 * 60 * 1000;
const todayUtc = () => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};
const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const daysFromToday = (days: number) => isoDay(new Date(todayUtc().getTime() + days * DAY));
const addMonthsIso = (iso: string, months: number) => {
    const date = new Date(`${iso}T00:00:00Z`);
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months + 1, 0)).getUTCDate();
    return isoDay(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, Math.min(date.getUTCDate(), lastDay))));
};

// ---- Fixtures ----------------------------------------------------------------
const ids = {
    designationId: 0,
    specificationId: 0,
    lotId: 0,
    providerA: "",
    providerB: "",
    financeUserId: "",
    marketId: 0, // approved deal that gets renewed, then replaced
    replacementId: 0,
};
let adminToken = "";
let financeToken = "";

type MarketBody = {
    id: number
    code?: string
    providerId: string
    lotId: number
    status: string
    startDate: string | null
    endDate: string | null
    predecessorMarketId: number | null
    predecessor: { id: number } | null
    successor: { id: number } | null
    renewals?: Array<{ previousEndDate: string; newEndDate: string; extensionMonths: number | null; reference: string | null }>
    _count: { invoices: number; renewals: number }
    lifecycle: { status: string; renewalCount: number; canRenew: boolean; canReplace: boolean; canSetContractPeriod: boolean }
};

const call = async (method: string, path: string, body?: unknown, token = adminToken) => {
    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
            "X-CSRF-Protection": "1",
            Origin: trustedOrigin,
            "Content-Type": "application/json",
            Cookie: `accessToken=${token}`,
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const json: unknown = response.status === 204 ? null : await response.json();
    return { status: response.status, body: json as MarketBody };
};

const expectStatus = (result: { status: number; body: unknown }, status: number, code?: string) => {
    assert.equal(result.status, status, JSON.stringify(result.body));
    if (code) assert.equal((result.body as { code?: string }).code, code);
};

const newMarket = (suffix: string, providerId: string, startDate: string, endDate: string) => ({
    marketNumber: `${prefix}-${suffix}`,
    providerId,
    lotId: ids.lotId,
    date: startDate,
    startDate,
    endDate,
});

const createApproved = async (suffix: string, startDate: string, endDate: string) => {
    const created = await call("POST", "/markets", newMarket(suffix, ids.providerA, startDate, endDate));
    expectStatus(created, 201);
    expectStatus(await call("PATCH", `/markets/${created.body.id}/status`, { status: "APPROVED" }), 200);
    return created.body.id;
};

before(async () => {
    const admin = await prisma.user.findFirst({ where: { role: "ADMIN", status: true }, select: { id: true } });
    assert.ok(admin, "an active ADMIN user must exist");
    adminToken = jwt.sign({ userId: admin.id }, secret, { algorithm: "HS256", expiresIn: "10m" });

    // Never used to log in: requests use a signed token, the hash is a placeholder.
    const finance = await prisma.user.create({
        data: { name: prefix, username: prefix.toLowerCase(), password: "not-a-real-hash", role: "FINANCE" },
    });
    ids.financeUserId = finance.id;
    financeToken = jwt.sign({ userId: finance.id }, secret, { algorithm: "HS256", expiresIn: "10m" });

    const designation = await prisma.designation.create({ data: { name: prefix } });
    ids.designationId = designation.id;
    const specification = await prisma.specifications.create({
        data: { type: "AO", designationId: designation.id, minAmount: 1000, maxAmount: 5000, year: 2026, status: "ATTRIBUTED"  },
    });
    ids.specificationId = specification.id;
    const lot = await prisma.lot.create({
        data: { name: prefix, designationId: designation.id, specificationsId: specification.id },
    });
    ids.lotId = lot.id;

    const provider = (suffix: string) => prisma.provider.create({
        data: {
            name: `${prefix}-${suffix}`, company: `${prefix}-${suffix}`,
            email: `${prefix.toLowerCase()}-${suffix.toLowerCase()}@example.test`,
            phone: "0", bankAccountNumber: "0", bankName: "Test", NIF: "0", NIS: "0",
            address: "Test", commercialRegisterNumber: "0",
        },
    });
    ids.providerA = (await provider("A")).id;
    ids.providerB = (await provider("B")).id;
});

after(async () => {
    // Children first; replacements before the Markets they point to.
    const markets = { marketNumber: { startsWith: prefix } };
    await prisma.invoice.deleteMany({ where: { market: markets } });
    await prisma.marketRenewal.deleteMany({ where: { market: markets } });
    await prisma.market.deleteMany({ where: { ...markets, predecessorMarketId: { not: null } } });
    await prisma.market.deleteMany({ where: markets });
    await prisma.lot.deleteMany({ where: { name: { startsWith: prefix } } });
    if (ids.specificationId) await prisma.specifications.deleteMany({ where: { id: ids.specificationId } });
    await prisma.provider.deleteMany({ where: { name: { startsWith: prefix } } });
    if (ids.designationId) await prisma.designation.deleteMany({ where: { id: ids.designationId } });
    if (ids.financeUserId) await prisma.user.deleteMany({ where: { id: ids.financeUserId } });
    await prisma.$disconnect();
});

// ---- 1. Contract period ------------------------------------------------------
describe("1. creating a deal with a contract period", () => {
    test("a valid period is stored and the deal awaits approval", async () => {
        const start = daysFromToday(-365);
        const end = daysFromToday(730);
        const { status, body } = await call("POST", "/markets", newMarket("MAIN", ids.providerA, start, end));
        expectStatus({ status, body }, 201);
        assert.equal(body.startDate?.slice(0, 10), start);
        assert.equal(body.endDate?.slice(0, 10), end);
        assert.equal(body.lifecycle.status, "PENDING_APPROVAL");
        ids.marketId = body.id;

        const approved = await call("PATCH", `/markets/${ids.marketId}/status`, { status: "APPROVED" });
        expectStatus(approved, 200);
        assert.equal(approved.body.lifecycle.status, "ACTIVE");
        assert.equal(approved.body.lifecycle.canRenew, true);
    });

    test("an end date before the start date is rejected", async () => {
        const result = await call("POST", "/markets", newMarket("BAD-PERIOD", ids.providerA, daysFromToday(10), daysFromToday(5)));
        expectStatus(result, 400, "VALIDATION_FAILED");
    });

    test("a deal without a contract period is rejected", async () => {
        const result = await call("POST", "/markets", {
            marketNumber: `${prefix}-NO-PERIOD`, providerId: ids.providerA, lotId: ids.lotId, date: daysFromToday(0),
        });
        expectStatus(result, 400, "VALIDATION_FAILED");
    });
});

// ---- 2-5. Renewal ------------------------------------------------------------
describe("2-5. renewing a deal with the same provider", () => {
    test("2. renewal extends the end date and keeps identity and provider", async () => {
        await prisma.invoice.createMany({
            data: [1, 2].map(n => ({
                invoiceNumber: `${prefix}-INV-${n}`, providerId: ids.providerA, marketId: ids.marketId, amount: 100 * n, quantity: n,
            })),
        });

        const before = await call("GET", `/markets/${ids.marketId}`);
        const currentEnd = before.body.endDate!.slice(0, 10);

        const renewed = await call("POST", `/markets/${ids.marketId}/renewals`, {
            currentEndDate: currentEnd, extensionMonths: 24, reference: "AV-01",
        });
        expectStatus(renewed, 201);
        assert.equal(renewed.body.id, ids.marketId, "same market");
        assert.equal(renewed.body.providerId, ids.providerA, "same provider");
        assert.equal(renewed.body.status, "APPROVED");
        assert.equal(renewed.body.endDate?.slice(0, 10), addMonthsIso(currentEnd, 24));
        assert.equal(renewed.body.lifecycle.renewalCount, 1);
    });

    test("3. renewal history records previous and new end dates; renewals can repeat", async () => {
        const current = await call("GET", `/markets/${ids.marketId}`);
        const currentEnd = current.body.endDate!.slice(0, 10);
        const target = addMonthsIso(currentEnd, 6);

        const second = await call("POST", `/markets/${ids.marketId}/renewals`, { currentEndDate: currentEnd, newEndDate: target });
        expectStatus(second, 201);

        const history = second.body.renewals ?? [];
        assert.equal(history.length, 2);
        const [latest, first] = history;
        assert.equal(latest?.previousEndDate.slice(0, 10), currentEnd);
        assert.equal(latest?.newEndDate.slice(0, 10), target);
        assert.equal(latest?.extensionMonths, null, "entered as a date");
        assert.equal(first?.extensionMonths, 24);
        assert.equal(first?.reference, "AV-01");
        assert.equal(first?.newEndDate.slice(0, 10), currentEnd);
    });

    test("4. invoices stay attached to the renewed deal", async () => {
        const invoices = await prisma.invoice.findMany({ where: { invoiceNumber: { startsWith: `${prefix}-INV-` } } });
        assert.equal(invoices.length, 2);
        assert.ok(invoices.every(invoice => invoice.marketId === ids.marketId));
        const detail = await call("GET", `/markets/${ids.marketId}`);
        assert.equal(detail.body._count.invoices, 2);
    });

    test("5. invalid renewal dates and durations are rejected", async () => {
        const current = await call("GET", `/markets/${ids.marketId}`);
        const currentEnd = current.body.endDate!.slice(0, 10);
        const renew = (body: unknown) => call("POST", `/markets/${ids.marketId}/renewals`, body);

        expectStatus(await renew({ currentEndDate: currentEnd, newEndDate: currentEnd }), 400, "INVALID_RENEWAL_END_DATE");
        expectStatus(await renew({ currentEndDate: currentEnd, newEndDate: daysFromToday(1) }), 400, "INVALID_RENEWAL_END_DATE");
        expectStatus(await renew({ currentEndDate: currentEnd, extensionMonths: 0 }), 400, "VALIDATION_FAILED");
        expectStatus(await renew({ currentEndDate: currentEnd, extensionMonths: 1.5 }), 400, "VALIDATION_FAILED");
        expectStatus(await renew({ currentEndDate: currentEnd }), 400, "VALIDATION_FAILED");
        expectStatus(await renew({ currentEndDate: currentEnd, extensionMonths: 6, newEndDate: addMonthsIso(currentEnd, 6) }), 400, "VALIDATION_FAILED");
        // A stale end date (e.g. a double submit) does not extend twice.
        expectStatus(await renew({ currentEndDate: daysFromToday(0), extensionMonths: 6 }), 409, "MARKET_CHANGED");

        const after = await call("GET", `/markets/${ids.marketId}`);
        assert.equal(after.body.endDate?.slice(0, 10), currentEnd, "end date unchanged");
        assert.equal(after.body.lifecycle.renewalCount, 2);
    });
});

// ---- 9. Authorization (before the deal is replaced) --------------------------
describe("9. unauthorized roles", () => {
    test("FINANCE can read but cannot renew or replace", async () => {
        expectStatus(await call("GET", `/markets/${ids.marketId}`, undefined, financeToken), 200);

        const current = await call("GET", `/markets/${ids.marketId}`);
        const renew = await call("POST", `/markets/${ids.marketId}/renewals`,
            { currentEndDate: current.body.endDate!.slice(0, 10), extensionMonths: 12 }, financeToken);
        expectStatus(renew, 403, "FORBIDDEN");

        const replace = await call("POST", `/markets/${ids.marketId}/replacement`,
            newMarket("FINANCE", ids.providerB, daysFromToday(0), daysFromToday(365)), financeToken);
        expectStatus(replace, 403, "FORBIDDEN");

        assert.equal(await prisma.market.count({ where: { marketNumber: `${prefix}-FINANCE` } }), 0);
        assert.equal((await call("GET", `/markets/${ids.marketId}`)).body.lifecycle.renewalCount, 2);
    });
});

// ---- 6-8. Replacement --------------------------------------------------------
describe("6-8. replacing a deal with another provider", () => {
    // No lotId: a replacement always inherits the lot of the deal it replaces.
    const replacementBody = (suffix: string, providerId: string) => ({
        marketNumber: `${prefix}-${suffix}`,
        providerId,
        date: daysFromToday(30),
        startDate: daysFromToday(30),
        endDate: daysFromToday(30 + 3 * 365),
    });

    test("6. the same provider is refused (that would be a renewal)", async () => {
        const result = await call("POST", `/markets/${ids.marketId}/replacement`, replacementBody("SAME", ids.providerA));
        expectStatus(result, 409, "REPLACEMENT_SAME_PROVIDER");
    });

    test("6. a replacement with another provider is a new pending deal on the same lot", async () => {
        const before = await prisma.market.findUniqueOrThrow({ where: { id: ids.marketId } });

        const result = await call("POST", `/markets/${ids.marketId}/replacement`, replacementBody("NEW", ids.providerB));
        expectStatus(result, 201);
        assert.notEqual(result.body.id, ids.marketId);
        assert.equal(result.body.providerId, ids.providerB);
        assert.equal(result.body.lotId, ids.lotId);
        assert.equal(result.body.status, "PENDING");
        assert.equal(result.body.lifecycle.renewalCount, 0, "not a renewal");
        ids.replacementId = result.body.id;

        // 7. The old deal is untouched, invoices and history included.
        const afterRow = await prisma.market.findUniqueOrThrow({ where: { id: ids.marketId } });
        assert.deepEqual(afterRow, before);
        assert.equal(await prisma.invoice.count({ where: { marketId: ids.marketId } }), 2);
        assert.equal(await prisma.marketRenewal.count({ where: { marketId: ids.marketId } }), 2);
    });

    test("8. both sides of the replacement relationship are visible", async () => {
        const previous = await call("GET", `/markets/${ids.marketId}`);
        assert.equal(previous.body.successor?.id, ids.replacementId);
        assert.equal(previous.body.lifecycle.status, "REPLACED");
        assert.equal(previous.body.lifecycle.canRenew, false);
        assert.equal(previous.body.lifecycle.canReplace, false);

        const replacement = await call("GET", `/markets/${ids.replacementId}`);
        assert.equal(replacement.body.predecessorMarketId, ids.marketId);
        assert.equal(replacement.body.predecessor?.id, ids.marketId);
    });

    test("8. a replaced deal cannot be replaced again or renewed", async () => {
        expectStatus(
            await call("POST", `/markets/${ids.marketId}/replacement`, replacementBody("SECOND", ids.providerB)),
            409, "MARKET_ALREADY_REPLACED",
        );
        const current = await call("GET", `/markets/${ids.marketId}`);
        expectStatus(
            await call("POST", `/markets/${ids.marketId}/renewals`, { currentEndDate: current.body.endDate!.slice(0, 10), extensionMonths: 6 }),
            409, "MARKET_ALREADY_REPLACED",
        );
    });
});

// ---- 10. Ineligible statuses --------------------------------------------------
describe("10. ineligible deal statuses", () => {
    const replacementBody = (suffix: string) => ({
        marketNumber: `${prefix}-${suffix}`, providerId: ids.providerB,
        date: daysFromToday(0), startDate: daysFromToday(0), endDate: daysFromToday(365),
    });

    test("a pending deal cannot be renewed or replaced", async () => {
        const pending = await call("POST", "/markets", newMarket("PENDING", ids.providerA, daysFromToday(0), daysFromToday(365)));
        expectStatus(pending, 201);
        expectStatus(await call("POST", `/markets/${pending.body.id}/renewals`,
            { currentEndDate: daysFromToday(365), extensionMonths: 6 }), 409, "MARKET_NOT_RENEWABLE");
        expectStatus(await call("POST", `/markets/${pending.body.id}/replacement`, replacementBody("PENDING-REPL")),
            409, "MARKET_NOT_REPLACEABLE");
    });

    test("a rejected deal cannot be renewed but can be re-awarded to another provider", async () => {
        const rejected = await call("POST", "/markets", newMarket("REJECTED", ids.providerA, daysFromToday(0), daysFromToday(365)));
        expectStatus(await call("PATCH", `/markets/${rejected.body.id}/status`, { status: "REJECTED" }), 200);
        expectStatus(await call("POST", `/markets/${rejected.body.id}/renewals`,
            { currentEndDate: daysFromToday(365), extensionMonths: 6 }), 409, "MARKET_NOT_RENEWABLE");

        const replacement = await call("POST", `/markets/${rejected.body.id}/replacement`, replacementBody("REJECTED-REPL"));
        expectStatus(replacement, 201);
        assert.equal(replacement.body.predecessor?.id, rejected.body.id);
    });

    test("an expired deal cannot be renewed", async () => {
        const id = await createApproved("EXPIRED", daysFromToday(-800), daysFromToday(-1));
        expectStatus(await call("POST", `/markets/${id}/renewals`,
            { currentEndDate: daysFromToday(-1), extensionMonths: 12 }), 409, "MARKET_EXPIRED");
        assert.equal((await call("GET", `/markets/${id}`)).body.lifecycle.status, "EXPIRED");
    });

    test("an approved deal without a contract period must record it first, once", async () => {
        // Simulates a Market created before contract periods existed.
        const legacy = await prisma.market.create({
            data: {
                marketNumber: `${prefix}-LEGACY`, providerId: ids.providerA, lotId: ids.lotId,
                date: new Date(), status: "APPROVED",
            },
        });

        const detail = await call("GET", `/markets/${legacy.id}`);
        assert.equal(detail.body.lifecycle.status, "PERIOD_NOT_SET");
        assert.equal(detail.body.lifecycle.canSetContractPeriod, true);
        expectStatus(await call("POST", `/markets/${legacy.id}/renewals`,
            { currentEndDate: daysFromToday(10), extensionMonths: 6 }), 409, "MARKET_CONTRACT_PERIOD_MISSING");
        expectStatus(await call("POST", `/markets/${legacy.id}/replacement`, replacementBody("LEGACY-REPL")),
            409, "MARKET_CONTRACT_PERIOD_MISSING");

        const period = { startDate: daysFromToday(-100), endDate: daysFromToday(400) };
        expectStatus(await call("PUT", `/markets/${legacy.id}/contract-period`, { startDate: period.endDate, endDate: period.startDate }),
            400, "VALIDATION_FAILED");
        const recorded = await call("PUT", `/markets/${legacy.id}/contract-period`, period);
        expectStatus(recorded, 200);
        assert.equal(recorded.body.lifecycle.status, "ACTIVE");
        expectStatus(await call("PUT", `/markets/${legacy.id}/contract-period`, period), 409, "MARKET_CONTRACT_PERIOD_ALREADY_SET");
    });
});
