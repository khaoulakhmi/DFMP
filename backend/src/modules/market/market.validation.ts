import { z } from "zod";
import { DealStatus } from "../../generated/prisma/enums";
import {
    cuidParamSchema,
    intIdParams,
    intIdParamsSchema,
    intIdSchema,
} from "../../utils/id";
import {
    paginationQueryShape,
    positiveIntegerQuery,
    sortOrderSchema,
} from "../../utils/pagination";
import { amountSchema } from "../../utils/amount";

// Accept YYYY-MM-DD, an ISO datetime with timezone, or a Date.
const dateSchema = z.union([
    z.iso.date(),
    z.iso.datetime({ offset: true }),
    z.date(),
]);

const optionalDate = dateSchema.nullable().optional();
const optionalText = z.string().trim().min(1).nullable().optional();

const toTime = (value: string | Date) =>
    (value instanceof Date ? value : new Date(value)).getTime();

// endDate is the last day covered and must come after startDate.
const periodOrder = {
    check: (body: {
        startDate?: string | Date | undefined;
        endDate?: string | Date | undefined;
    }) =>
        body.startDate === undefined ||
        body.endDate === undefined ||
        toTime(body.endDate) > toTime(body.startDate),
    message: { message: "endDate must be after startDate", path: ["endDate"] },
};

// Fields shared by create and replacement (the replacement inherits the lot).
const contractFields = {
    marketNumber: z.string().trim().min(1, "Market number is required"),
    providerId: cuidParamSchema,
    date: dateSchema,
    startDate: dateSchema,
    endDate: dateSchema,

    depositDate: optionalDate,
    visaNumberCM: optionalText,
    visaDateCM: optionalDate,
    visaNumberCF: optionalText,
    visaDateCF: optionalDate,
};

export const createMarketSchema = z.object({
    body: z
        .object({ ...contractFields, lotId: intIdSchema })
        .strict()
        .refine(periodOrder.check, periodOrder.message),
});

export const updateMarketSchema = z.object({
    params: intIdParams,
    body: z
        .object({ ...contractFields, lotId: intIdSchema })
        .partial()
        .strict()
        .refine(
            (body) => Object.values(body).some((value) => value !== undefined),
            { message: "Provide at least one field to update" },
        )
        .refine(periodOrder.check, periodOrder.message),
});

// POST /markets/:id/replacement — a new Market (other provider) on the same lot.
export const replaceMarketSchema = z.object({
    params: intIdParams,
    body: z
        .object(contractFields)
        .strict()
        .refine(periodOrder.check, periodOrder.message),
});

// POST /markets/:id/renewals — extend the end date, same provider.
export const renewMarketSchema = z.object({
    params: intIdParams,
    body: z
        .object({
            // The end date the client saw; a mismatch means someone renewed meanwhile.
            currentEndDate: dateSchema,
            extensionMonths: z.number().int().min(1).max(120).optional(),
            newEndDate: dateSchema.optional(),
            reference: z.string().trim().min(1).max(100).nullable().optional(),
            decisionDate: optionalDate,
        })
        .strict()
        .refine(
            (body) =>
                (body.extensionMonths === undefined) !==
                (body.newEndDate === undefined),
            {
                message: "Provide either extensionMonths or newEndDate",
                path: ["extensionMonths"],
            },
        ),
});

// PUT /markets/:id/contract-period — record the period of a Market that has none.
export const contractPeriodSchema = z.object({
    params: intIdParams,
    body: z
        .object({ startDate: dateSchema, endDate: dateSchema })
        .strict()
        .refine(periodOrder.check, periodOrder.message),
});

export const marketIdSchema = intIdParamsSchema;

export const marketListQuerySchema = z
    .object({
        ...paginationQueryShape,

        providerId: cuidParamSchema.optional(),
        lotId: positiveIntegerQuery.optional(),
        status: z.enum(DealStatus).optional(),

        sortBy: z
            .enum([
                "id",
                "marketNumber",
                "date",
                "status",
                "createdAt",
                "updatedAt",
            ])
            .default("createdAt"),

        sortOrder: sortOrderSchema.default("desc"),
    })
    .strict();

export const getMarketsSchema = z.object({
    query: marketListQuerySchema,
});

export type MarketListQuery = z.infer<typeof marketListQuerySchema>;

export const updateMarketStatusSchema = z.object({
    params: intIdParams,
    body: z
        .object({
            status: z.enum(["APPROVED", "REJECTED"]),
        })
        .strict(),
});

// The full price list (BPU) of a market: one price per lot line.
export const setMarketItemsSchema = z.object({
    params: intIdParams,
    body: z
        .object({
            items: z.array(
                z
                    .object({
                        lotItemId: intIdSchema,
                        unitPrice: amountSchema,
                    })
                    .strict(),
            ),
        })
        .strict(),
});

export type SetMarketItemsDTO = z.infer<typeof setMarketItemsSchema>["body"];
