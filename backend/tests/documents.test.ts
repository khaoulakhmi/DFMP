/**
 * Integration tests for document upload / download / delete (U-1).
 *
 * Creates its own fixtures (prefixed DFMP-DOCS-<timestamp>), calls the API
 * over HTTP and removes everything afterwards.
 *
 *   npm run test:documents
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
if (!frontendUrl) throw new Error("Set FRONTEND_URL");
const trustedOrigin = new URL(frontendUrl).origin;

const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
});
const prefix = `DFMP-DOCS-${Date.now()}`;

const tokens = { admin: "", finance: "" };
const fixtures = {
    designationId: 0,
    specificationId: 0,
    financeUserId: "",
    documentId: 0,
};

// The smallest thing that starts like a real PDF.
const PDF_BYTES = Buffer.from("%PDF-1.4\n% DFMP test\n%%EOF\n");
const FILE_NAME = "Cahier été 2027.pdf"; // accents + spaces on purpose

const signToken = (userId: string) =>
    jwt.sign({ userId }, secret, { algorithm: "HS256", expiresIn: "5m" });

const headers = (token: string) => ({
    "X-CSRF-Protection": "1",
    Origin: trustedOrigin,
    Cookie: `accessToken=${token}`,
});

type Body = Record<string, unknown>;

// multipart/form-data: fetch sets the Content-Type (with the boundary) itself.
const upload = async (
    token: string,
    fields: Record<string, string>,
    content: Buffer,
    type: string,
    name = FILE_NAME,
) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    form.append("file", new Blob([new Uint8Array(content)], { type }), name);

    const response = await fetch(`${API_URL}/documents`, {
        method: "POST",
        headers: headers(token),
        body: form,
    });
    return { status: response.status, body: (await response.json()) as Body };
};

const specFields = (kind = "SPECIFICATION") => ({
    kind,
    specificationsId: String(fixtures.specificationId),
});

const countSpecDocuments = () =>
    prisma.document.count({
        where: { specificationsId: fixtures.specificationId },
    });

before(async () => {
    const admin = await prisma.user.findFirst({
        where: { role: "ADMIN", status: true },
        select: { id: true },
    });
    assert.ok(admin, "an active ADMIN user must exist");
    tokens.admin = signToken(admin.id);

    const finance = await prisma.user.create({
        data: {
            name: prefix,
            username: prefix.toLowerCase(),
            password: "not-used", // we sign the token ourselves
            role: "FINANCE",
        },
    });
    fixtures.financeUserId = finance.id;
    tokens.finance = signToken(finance.id);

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
        },
    });
    fixtures.specificationId = specification.id;
});

after(async () => {
    // Delete leftover documents through the API, so their files go too.
    if (fixtures.specificationId) {
        const left = await prisma.document.findMany({
            where: { specificationsId: fixtures.specificationId },
            select: { id: true },
        });
        for (const { id } of left) {
            await fetch(`${API_URL}/documents/${id}`, {
                method: "DELETE",
                headers: headers(tokens.admin),
            });
        }
        await prisma.specifications.deleteMany({
            where: { id: fixtures.specificationId },
        });
    }
    if (fixtures.designationId)
        await prisma.designation.deleteMany({
            where: { id: fixtures.designationId },
        });
    if (fixtures.financeUserId)
        await prisma.user.deleteMany({ where: { id: fixtures.financeUserId } });
    await prisma.$disconnect();
});

describe("uploading a document", () => {
    test("admin uploads a PDF to a cahier des charges", async () => {
        const { status, body } = await upload(
            tokens.admin,
            specFields(),
            PDF_BYTES,
            "application/pdf",
        );
        assert.equal(status, 201, JSON.stringify(body));
        assert.equal(typeof body.id, "number");
        assert.equal(body.originalName, FILE_NAME);
        assert.equal(body.size, PDF_BYTES.length);
        assert.equal(body.storedName, undefined, "storedName must stay private");
        fixtures.documentId = body.id as number;
    });

    test("a text file sent as PDF is refused", async () => {
        const { status, body } = await upload(
            tokens.admin,
            specFields(),
            Buffer.from("I am not a PDF"),
            "application/pdf",
        );
        assert.equal(status, 415);
        assert.equal(body.code, "DOCUMENT_CONTENT_INVALID");
    });

    test("a type other than PDF/JPG/PNG is refused", async () => {
        const { status, body } = await upload(
            tokens.admin,
            specFields(),
            Buffer.from("hello"),
            "text/plain",
            "notes.txt",
        );
        assert.equal(status, 415);
        assert.equal(body.code, "DOCUMENT_TYPE_NOT_ALLOWED");
    });

    test("a contract cannot be attached to a cahier des charges", async () => {
        const { status, body } = await upload(
            tokens.admin,
            specFields("CONTRACT"),
            PDF_BYTES,
            "application/pdf",
        );
        assert.equal(status, 400);
        assert.equal(body.code, "DOCUMENT_KIND_INVALID");
    });

    test("exactly one target is required", async () => {
        const { status, body } = await upload(
            tokens.admin,
            { kind: "OTHER" },
            PDF_BYTES,
            "application/pdf",
        );
        assert.equal(status, 400);
        assert.equal(body.code, "VALIDATION_FAILED");
    });

    test("refused uploads leave no row behind", async () => {
        assert.equal(await countSpecDocuments(), 1);
    });

    test("finance cannot upload", async () => {
        const { status } = await upload(
            tokens.finance,
            specFields(),
            PDF_BYTES,
            "application/pdf",
        );
        assert.equal(status, 403);
        assert.equal(await countSpecDocuments(), 1);
    });
});

describe("reading documents", () => {
    test("finance can list the documents of a cahier", async () => {
        const response = await fetch(
            `${API_URL}/documents?specificationsId=${fixtures.specificationId}`,
            { headers: headers(tokens.finance) },
        );
        assert.equal(response.status, 200);
        const list = (await response.json()) as Body[];
        assert.equal(list.length, 1);
        assert.equal(list[0]?.id, fixtures.documentId);
    });

    test("finance can download the exact same bytes", async () => {
        const response = await fetch(
            `${API_URL}/documents/${fixtures.documentId}/download`,
            { headers: headers(tokens.finance) },
        );
        assert.equal(response.status, 200);
        assert.match(
            response.headers.get("content-disposition") ?? "",
            /^attachment/,
        );
        const bytes = Buffer.from(await response.arrayBuffer());
        assert.ok(bytes.equals(PDF_BYTES));
    });

    test("inline=1 opens the PDF instead of saving it", async () => {
        const response = await fetch(
            `${API_URL}/documents/${fixtures.documentId}/download?inline=1`,
            { headers: headers(tokens.finance) },
        );
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("content-disposition"), null);
        assert.match(response.headers.get("content-type") ?? "", /application\/pdf/);
        await response.arrayBuffer();
    });
});

describe("deleting a document", () => {
    test("finance cannot delete", async () => {
        const response = await fetch(
            `${API_URL}/documents/${fixtures.documentId}`,
            { method: "DELETE", headers: headers(tokens.finance) },
        );
        assert.equal(response.status, 403);
    });

    test("admin deletes, then the download is 404", async () => {
        const deleted = await fetch(
            `${API_URL}/documents/${fixtures.documentId}`,
            { method: "DELETE", headers: headers(tokens.admin) },
        );
        assert.equal(deleted.status, 204);

        const download = await fetch(
            `${API_URL}/documents/${fixtures.documentId}/download`,
            { headers: headers(tokens.admin) },
        );
        assert.equal(download.status, 404);
        assert.equal(await countSpecDocuments(), 0);
    });
});