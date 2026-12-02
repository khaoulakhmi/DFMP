import { z } from "zod";
import { TVA } from "../../generated/prisma/enums";
import { intIdParams, intIdParamsSchema, intIdSchema } from "../../utils/id";
import {
    paginationQueryShape,
    positiveIntegerQuery,
    sortOrderSchema,
} from "../../utils/pagination";





const productBodySchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    unit: z.string().trim().min(1, "Unit is required"),
    tva: z.enum(TVA),
    designationId: intIdSchema,
}).strict();

export const createProductSchema = z.object({
    body: productBodySchema,
});
export const updateProductSchema = z.object({
    params: intIdParams,
    body: productBodySchema.partial().refine(
        body => Object.keys(body).length > 0,
        "Provide at least one field to update",
    ),
});

export const productIdSchema = intIdParamsSchema;

export const productListQuerySchema = z.object({
    ...paginationQueryShape,

    designationId: positiveIntegerQuery.optional(),
    lotId: positiveIntegerQuery.optional(),
    // Products that are not in this lot (unassigned or in another lot).
    notInLotId: positiveIntegerQuery.optional(),
    tva: z.enum(TVA).optional(),

    sortBy: z
        .enum(["name", "unit", "createdAt"])
        .default("createdAt"),
    sortOrder: sortOrderSchema.default("desc"),
}).strict().refine(
    query => query.lotId === undefined || query.notInLotId === undefined,
    { message: "Use either lotId or notInLotId", path: ["notInLotId"] },
);

export const getProductsSchema = z.object({
    query: productListQuerySchema,
});

export type ProductListQuery =
    z.infer<typeof productListQuerySchema>;