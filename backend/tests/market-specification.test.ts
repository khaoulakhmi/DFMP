/**
 * Integration tests for the rule Market -> Lot -> Cahier de Charge.
 *
 * Creates its own fixtures (prefixed DFMP-SPEC-RULE-<timestamp>) directly in
 * the database, calls the API over HTTP and removes every fixture afterwards.
 *
 * Run against a running API that includes this rule:
 *   API_URL=http://localhost:4000/api npm run test:market-specification
 * Loads backend/.env and prefers DATABASE_URL_HOST over DATABASE_URL.
 */
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const API_URL = (process.env.API_URL ?? "http://localhost:4000/api").replace(
    /\/+$/,
    "",
);
const connectionString =
    process.env.DATABASE_URL_HOST || process.env.DATABASE_URL;
const secret = process.env.ACCESS_TOKEN_SECRET;
const frontendUrl = process.env.FRONTEND_URL;

if (!connectionString) throw new Error("Set DATABASE_URL_HOST or DATABASE_URL");
if (!secret) throw new Error("Set ACCESS_TOKEN_SECRET");
// Write requests must come from the trusted frontend origin (CSRF middleware).
if (!frontendUrl) throw new Error("Set FRONTEND_URL");
const trustedOrigin = new URL(frontendUrl).origin;

const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
});
const prefix = `DFMP-SPEC-RULE-${Date.now()}`;

let adminToken = "";

const fixtures = {
    designationId: 0,
    specificationId: 0,
    providerId: "",
    lotWithSpecId: 0,
    lotWithoutSpecId: 0,
    spareLotId: 0,
    marketId: 0,
};

type ErrorBody = { code?: string; message?: string };

const call = async (method: string, path: string, body?: unknown) => {
    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
            "X-CSRF-Protection": "1",
            Origin: trustedOrigin,
            "Content-Type": "application/json",
            Cookie: `accessToken=${adminToken}`,
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const json: unknown =
        response.status === 204 ? null : await response.json();
    return {
        status: response.status,
        body: json as ErrorBody & { id?: number },
    };
};

const marketPayload = (lotId: number, suffix: string) => ({
    marketNumber: `${prefix}-${suffix}`,
    providerId: fixtures.providerId,
    lotId,
    date: "2026-01-15",
    startDate: "2026-01-15",
    endDate: "2028-01-14",
});

before(async () => {
    const admin = await prisma.user.findFirst({
        where: { role: "ADMIN", status: true },
        select: { id: true },
    });
    assert.ok(admin, "an active ADMIN user must exist");
    adminToken = jwt.sign({ userId: admin.id }, secret, {
        algorithm: "HS256",
        expiresIn: "5m",
    });

    const designation = await prisma.designation.create({
        data: { name: prefix },
    });
    fixtures.designationId = designation.id;

    const specification = await prisma.specifications.create({
        data: {
            type: "AO",
            designationId: designation.id,
            minAmount: 1000,
            maxAmount: 5000,
            year: 2026,
            status: "ATTRIBUTED",
        },
    });
    fixtures.specificationId = specification.id;

    const provider = await prisma.provider.create({
        data: {
            name: prefix,
            company: prefix,
            email: `${prefix.toLowerCase()}@example.test`,
            phone: "0000000000",
            bankAccountNumber: "0",
            bankName: "Test",
            NIF: "0",
            NIS: "0",
            address: "Test",
            commercialRegisterNumber: "0",
        },
    });
    fixtures.providerId = provider.id;

    const lot = (name: string, specificationsId: number | null) =>
        prisma.lot.create({
            data: {
                name: `${prefix}-${name}`,
                designationId: designation.id,
                specificationsId,
            },
        });

    fixtures.lotWithSpecId = (await lot("with-spec", specification.id)).id;
    fixtures.lotWithoutSpecId = (await lot("without-spec", null)).id;
    fixtures.spareLotId = (await lot("spare", specification.id)).id;
});

after(async () => {
    // Children first; each step runs even if a test failed half-way.
    await prisma.market.deleteMany({
        where: { marketNumber: { startsWith: prefix } },
    });
    await prisma.lot.deleteMany({ where: { name: { startsWith: prefix } } });
    if (fixtures.specificationId)
        await prisma.specifications.deleteMany({
            where: { id: fixtures.specificationId },
        });
    if (fixtures.providerId)
        await prisma.provider.deleteMany({
            where: { id: fixtures.providerId },
        });
    if (fixtures.designationId)
        await prisma.designation.deleteMany({
            where: { id: fixtures.designationId },
        });
    await prisma.$disconnect();
});

describe("creating a market", () => {
    test("succeeds when the lot has a Cahier de Charge", async () => {
        const { status, body } = await call(
            "POST",
            "/markets",
            marketPayload(fixtures.lotWithSpecId, "OK"),
        );
        assert.equal(status, 201, JSON.stringify(body));
        assert.ok(typeof body.id === "number");
        fixtures.marketId = body.id;
    });

    test("is rejected when the lot has no Cahier de Charge", async () => {
        const { status, body } = await call(
            "POST",
            "/markets",
            marketPayload(fixtures.lotWithoutSpecId, "NO-SPEC"),
        );
        assert.equal(status, 409, JSON.stringify(body));
        assert.equal(body.code, "MARKET_LOT_WITHOUT_SPECIFICATION");
        assert.equal(
            body.message,
            "Cannot create a Market without an associated Cahier de Charge",
        );
        assert.equal(
            await prisma.market.count({
                where: { marketNumber: `${prefix}-NO-SPEC` },
            }),
            0,
        );
    });

      test("is rejected when the Cahier de Charge is not attributed yet", async () => {
      const draft = await prisma.specifications.create({
          data: { type: "AO", designationId: fixtures.designationId!, minAmount: 1000, maxAmount: 5000, year: 2026 },
      });
      const lot = await prisma.lot.create({
          data: { name: `${prefix}-draft-spec`, designationId: fixtures.designationId!, specificationsId: draft.id },
      });
      try {
          const { status, body } = await call("POST", "/markets", marketPayload(lot.id, "DRAFT-SPEC"));
          assert.equal(status, 409, JSON.stringify(body));
          assert.equal(body.code, "MARKET_SPECIFICATION_NOT_ATTRIBUTED");
      } finally {
          await prisma.lot.delete({ where: { id: lot.id } });
          await prisma.specifications.delete({ where: { id: draft.id } });
      }
  });

    test("is rejected when the lot does not exist", async () => {
        const { status, body } = await call(
            "POST",
            "/markets",
            marketPayload(2_147_483_000, "NO-LOT"),
        );
        assert.equal(status, 400, JSON.stringify(body));
        assert.equal(body.code, "INVALID_REFERENCE");
    });
});

describe("keeping existing markets attached to a Cahier de Charge", () => {
    test("moving a market to a lot without a Cahier de Charge is rejected", async () => {
        assert.ok(fixtures.marketId, "market fixture was created");
        const { status, body } = await call(
            "PATCH",
            `/markets/${fixtures.marketId}`,
            { lotId: fixtures.lotWithoutSpecId },
        );
        assert.equal(status, 409, JSON.stringify(body));
        assert.equal(body.code, "MARKET_LOT_WITHOUT_SPECIFICATION");
    });

    test("removing the Cahier de Charge of a lot with markets is rejected", async () => {
        const { status, body } = await call(
            "PUT",
            `/lots/${fixtures.lotWithSpecId}`,
            { specificationsId: null },
        );
        assert.equal(status, 409, JSON.stringify(body));
        assert.equal(body.code, "LOT_SPECIFICATION_REQUIRED");

        const lot = await prisma.lot.findUnique({
            where: { id: fixtures.lotWithSpecId },
        });
        assert.equal(
            lot?.specificationsId,
            fixtures.specificationId,
            "lot keeps its Cahier de Charge",
        );
    });

    test("detaching that lot through the specification's lot list is rejected", async () => {
        const { status, body } = await call(
            "PUT",
            `/specifications/${fixtures.specificationId}`,
            {
                lotIds: [fixtures.spareLotId],
            },
        );
        assert.equal(status, 409, JSON.stringify(body));
        assert.equal(body.code, "SPECIFICATION_LOCKED");

        const lot = await prisma.lot.findUnique({
            where: { id: fixtures.lotWithSpecId },
        });
        assert.equal(
            lot?.specificationsId,
            fixtures.specificationId,
            "lot keeps its Cahier de Charge",
        );
    });

    test("removing the Cahier de Charge of a lot without markets still works", async () => {
        const { status, body } = await call(
            "PUT",
            `/lots/${fixtures.spareLotId}`,
            { specificationsId: null },
        );
        assert.equal(status, 200, JSON.stringify(body));

        const lot = await prisma.lot.findUnique({
            where: { id: fixtures.spareLotId },
        });
        assert.equal(lot?.specificationsId, null);
    });
});
