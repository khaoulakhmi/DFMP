import z from "zod";
import { intIdParams, intIdParamsSchema, intIdSchema } from "../../utils/id";
import { amountSchema } from "../../utils/amount";
import {
    booleanQuery,
    paginationQueryShape,
    positiveIntegerQuery,
    sortOrderSchema,
} from "../../utils/pagination";
import { tenderingFieldsSchema } from "../tendering/tendering.validation";

const optionalDate = z.union([z.string(), z.date()]).nullable().optional();
const nullableText = z.string().trim().nullable().optional();

// 1. Base object schema, no refinements
const specificationBodySchema = z.object({
    type: z.string().trim().min(2, "Type is required"),
    designationId: intIdSchema,
    minAmount: amountSchema,
    maxAmount: amountSchema,
    year: z.number().int().min(2000).max(2100),
    depositDateCM: optionalDate,
    sessionDate: optionalDate,
    visaDate: optionalDate,
    visaNumber: nullableText,
    lotIds: z.array(intIdSchema).optional(),
    tendering: tenderingFieldsSchema.optional(),
});

// 2. Create schema = base + refinement
export const createSpecificationSchema = z.object({
    body: specificationBodySchema.refine(
        data => data.maxAmount >= data.minAmount,
        {
            message: "Maximum amount must be greater than or equal to minimum amount",
            path: ["maxAmount"],
        }
    ),
});

// 3. Update schema = partial of the base (no refinement issue), with its own conditional check
export const updateSpecificationSchema = z.object({
    params: intIdParams,
    body: specificationBodySchema.partial().refine(
        data => {
            if (data.minAmount !== undefined && data.maxAmount !== undefined) {
                return data.maxAmount >= data.minAmount;
            }
            return true;
        },
        {
            message: "Maximum amount must be greater than or equal to minimum amount",
            path: ["maxAmount"],
        }
    ),
});

export const specificationIdSchema = intIdParamsSchema;

export const specificationListQuerySchema = z.object({
    ...paginationQueryShape,

    designationId: positiveIntegerQuery.optional(),
    year: positiveIntegerQuery.pipe(z.number().min(2000).max(2100)).optional(),
    type: z.string().trim().min(1).max(20).optional(),
    hasTendering: booleanQuery.optional(),

    sortBy: z
        .enum(["year", "type", "minAmount", "maxAmount", "id"])
        .default("year"),
    sortOrder: sortOrderSchema.default("desc"),
}).strict();

export const getSpecificationsSchema = z.object({
    query: specificationListQuerySchema,
});

export type SpecificationListQuery =
    z.infer<typeof specificationListQuerySchema>;

    const optionalJournal = z.string().trim().min(1).nullable().optional();

// One publication in the newspapers (P-5). At least one printed newspaper with its date.
export const publishSpecificationSchema = z.object({
    params: intIdParams,
    body: z.object({
        arabicJournal: optionalJournal,
        arabicDate: optionalDate,
        frenchJournal: optionalJournal,
        frenchDate: optionalDate,
        arabicOnlineJournal: optionalJournal,
        frenchOnlineJournal: optionalJournal,
    }).strict().refine(
        body => Boolean(body.arabicJournal && body.arabicDate) || Boolean(body.frenchJournal && body.frenchDate),
        { message: "Give at least one newspaper with its publication date", path: ["arabicJournal"] },
    ),
});

export const updateSpecificationStatusSchema = z.object({
    params: intIdParams,
    body: z.object({
        status: z.enum(["VALIDATED", "ATTRIBUTED"]),
    }).strict(),
});

export type PublishSpecificationDTO = z.infer<typeof publishSpecificationSchema>["body"];
export type UpdateSpecificationStatusDTO = z.infer<typeof updateSpecificationStatusSchema>["body"];