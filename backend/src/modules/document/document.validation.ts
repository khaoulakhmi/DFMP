import { z } from 'zod'
import { DocumentKind } from '../../generated/prisma/enums'
import { intIdParamSchema, intIdParams } from '../../utils/id'

// In multipart forms and in URLs, everything arrives as text: "12".
const idFromText = intIdParamSchema.transform(Number)

const exactlyOneTarget = (value: {
    specificationsId?: number | undefined
    marketId?: number | undefined
}) => (value.specificationsId === undefined) !== (value.marketId === undefined)

const oneTargetMessage = {
    message: 'Give exactly one of specificationsId or marketId',
    path: ['specificationsId'],
}

// Fields sent next to the file. Parsed in the controller, AFTER multer.
export const uploadDocumentBodySchema = z
    .object({
        kind: z.enum(DocumentKind),
        specificationsId: idFromText.optional(),
        marketId: idFromText.optional(),
    })
    .strict()
    .refine(exactlyOneTarget, oneTargetMessage)

export type UploadDocumentDTO = z.infer<typeof uploadDocumentBodySchema>

// GET /documents?marketId=3  or  ?specificationsId=5
export const listDocumentsSchema = z.object({
    query: z
        .object({
            specificationsId: idFromText.optional(),
            marketId: idFromText.optional(),
        })
        .strict()
        .refine(exactlyOneTarget, oneTargetMessage),
})

export type DocumentListQuery = z.infer<typeof listDocumentsSchema>['query']

export const documentIdSchema = z.object({ params: intIdParams })