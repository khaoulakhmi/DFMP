import z from "zod";
import { intIdParams, intIdParamsSchema, intIdSchema, MAX_DB_INT, intIdParamSchema } from "../../utils/id";
import {
    booleanQuery,
    paginationQueryShape,
    positiveIntegerQuery,
    sortOrderSchema,
} from "../../utils/pagination";
import { amountSchema } from "../../utils/amount";

const lotBodyFields = {
    name: z.string().trim().min(1, "Name is required"),
    designationId: intIdSchema,
    specificationsId: intIdSchema.nullable().optional(),
};

export const lotIdSchema = intIdParamsSchema;

export const createLotSchema = z.object({
    body: z.object(lotBodyFields).strict(),
});

export const updateLotSchema = z.object({
    params: intIdParams,
    body: z.object({
        name: lotBodyFields.name.optional(),
        designationId: lotBodyFields.designationId.optional(),
        specificationsId: lotBodyFields.specificationsId,
    }).strict().refine(
        (data) => Object.keys(data).length > 0,
        { message: "Provide at least one field to update" },
    ),
});

export const lotListQuerySchema = z.object({
    ...paginationQueryShape,

    designationId: positiveIntegerQuery.optional(),
    specificationsId: positiveIntegerQuery.optional(),
    hasSpecification: booleanQuery.optional(),
    readyForMarket: booleanQuery.optional(),
    
    sortBy: z
        .enum(["name", "createdAt"])
        .default("createdAt"),
    sortOrder: sortOrderSchema.default("desc"),
}).strict().refine(
    query => query.specificationsId === undefined || query.hasSpecification === undefined,
    { message: "Use either specificationsId or hasSpecification", path: ["hasSpecification"] },
);

export const getLotsSchema = z.object({
    query: lotListQuerySchema,
});

// ---- Lot items (a product inside a lot) ----

const quantitySchema = z.number()
    .int("Quantity must be a whole number")
    .nonnegative("Quantity cannot be negative")
    .max(MAX_DB_INT);

const lotItemFields = z.object({
    productId: intIdSchema,
    quantityMin: quantitySchema,
    quantityMax: quantitySchema,
    evaluationPrice: amountSchema.nullable().optional(),
}).strict();

const lotItemParams = z.object({
    id: intIdParamSchema,       // the lot
    itemId: intIdParamSchema,   // the line
});

export const addLotItemSchema = z.object({
    params: intIdParams,
    body: lotItemFields.refine(
        body => body.quantityMin <= body.quantityMax,
        { message: "Minimum quantity cannot exceed maximum quantity", path: ["quantityMin"] },
    ),
});

// The product of a line can't be changed: remove the line and add another.
export const updateLotItemSchema = z.object({
    params: lotItemParams,
    body: lotItemFields.omit({ productId: true }).partial().refine(
        body => Object.keys(body).length > 0,
        "Provide at least one field to update",
    ),
});

export const lotItemIdSchema = z.object({ params: lotItemParams });

export type AddLotItemDTO = z.infer<typeof addLotItemSchema>["body"];
export type UpdateLotItemDTO = z.infer<typeof updateLotItemSchema>["body"];

export type LotListQuery = z.infer<typeof lotListQuerySchema>;