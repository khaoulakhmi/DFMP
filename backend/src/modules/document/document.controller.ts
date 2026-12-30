import type { NextFunction, Request, Response } from 'express'
import { parseIntIdParam } from '../../utils/id'
import { notFoundError } from '../../utils/AppError'
import { DocumentService } from './document.service'
import { removeFile } from './document.files'
import {
    uploadDocumentBodySchema,
    type DocumentListQuery,
} from './document.validation'

export const DocumentController = {
    // POST /documents  (multipart: file + kind + specificationsId | marketId)
    async upload(req: Request, res: Response, next: NextFunction) {
        // uploadSingleDocument already refused requests without a file.
        const file = req.file!
        try {
            const dto = uploadDocumentBodySchema.parse(req.body)
            const document = await DocumentService.upload(file, dto, req.user!.id)
            res.status(201).json(document)
        } catch (error: unknown) {
            // Bad fields (zod) → the file must go too.
            await removeFile(file.path).catch(() => undefined)
            next(error)
        }
    },

    // GET /documents?marketId=3
    async list(
        _req: Request,
        res: Response<unknown, { validatedQuery: DocumentListQuery }>,
        next: NextFunction,
    ) {
        try {
            res.json(await DocumentService.list(res.locals.validatedQuery))
        } catch (error: unknown) {
            next(error)
        }
    },

    // GET /documents/:id/download        → saves the file
    // GET /documents/:id/download?inline=1 → opens it in the browser (PDF preview)
    async download(req: Request, res: Response, next: NextFunction) {
        try {
            const id = parseIntIdParam(req.params.id)
            const document = await DocumentService.getForDownload(id)

            if (req.query.inline === '1') {
                res.type(document.mimeType)
            } else {
                res.attachment(document.originalName)
            }

            res.sendFile(
                document.fullPath,
                {
                    headers: {
                        'X-Content-Type-Options': 'nosniff',
                        'Cache-Control': 'private, no-store',
                    },
                },
                (error?: NodeJS.ErrnoException) => {
                    if (!error) return
                    next(error.code === 'ENOENT' ? notFoundError('Document file') : error)
                },
            )
        } catch (error: unknown) {
            next(error)
        }
    },

    // DELETE /documents/:id
    async remove(req: Request, res: Response, next: NextFunction) {
        try {
            await DocumentService.remove(parseIntIdParam(req.params.id))
            res.status(204).end()
        } catch (error: unknown) {
            next(error)
        }
    },
}