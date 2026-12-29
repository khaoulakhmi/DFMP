import prisma from '../../config/prisma'
import { DocumentKind } from '../../generated/prisma/enums'
import { AppError, notFoundError } from '../../utils/AppError'
import { hasValidSignature, removeFile, storedFilePath } from './document.files'
import type { DocumentListQuery, UploadDocumentDTO } from './document.validation'

// Which kinds make sense for which target.
const SPECIFICATION_KINDS = new Set<DocumentKind>([
    DocumentKind.SPECIFICATION,
    DocumentKind.OTHER,
])
const MARKET_KINDS = new Set<DocumentKind>([
    DocumentKind.CONTRACT,
    DocumentKind.RENEWAL,
    DocumentKind.OTHER,
])

const kindNotAllowed = () => new AppError({
    statusCode: 400,
    code: 'DOCUMENT_KIND_INVALID',
    message: 'This kind of document does not fit this record',
})

// What the API returns. storedName stays private (it is the path on disk).
const documentSelect = {
    id: true,
    kind: true,
    originalName: true,
    mimeType: true,
    size: true,
    specificationsId: true,
    marketId: true,
    createdAt: true,
    uploadedBy: { select: { id: true, name: true } },
} as const

const assertTargetExists = async (dto: UploadDocumentDTO) => {
    if (dto.specificationsId !== undefined) {
        if (!SPECIFICATION_KINDS.has(dto.kind)) throw kindNotAllowed()
        const found = await prisma.specifications.findUnique({
            where: { id: dto.specificationsId },
            select: { id: true },
        })
        if (!found) throw notFoundError('Specification')
        return
    }

    if (!MARKET_KINDS.has(dto.kind)) throw kindNotAllowed()
    const found = await prisma.market.findUnique({
        where: { id: dto.marketId! },
        select: { id: true },
    })
    if (!found) throw notFoundError('Market')
}

export const DocumentService = {
    // The file is already on disk (multer). Any error here deletes it.
    async upload(file: Express.Multer.File, dto: UploadDocumentDTO, userId: string) {
        try {
            if (!(await hasValidSignature(file.path, file.mimetype))) {
                throw new AppError({
                    statusCode: 415,
                    code: 'DOCUMENT_CONTENT_INVALID',
                    message: 'The file content does not match its type',
                })
            }

            await assertTargetExists(dto)

            return await prisma.document.create({
                data: {
                    kind: dto.kind,
                    originalName: file.originalname,
                    storedName: file.filename,
                    mimeType: file.mimetype,
                    size: file.size,
                    specificationsId: dto.specificationsId ?? null,
                    marketId: dto.marketId ?? null,
                    uploadedById: userId,
                },
                select: documentSelect,
            })
        } catch (error: unknown) {
            await removeFile(file.path)
            throw error
        }
    },

    async list(query: DocumentListQuery) {
        return prisma.document.findMany({
            where: {
                ...(query.specificationsId !== undefined && {
                    specificationsId: query.specificationsId,
                }),
                ...(query.marketId !== undefined && { marketId: query.marketId }),
            },
            orderBy: { createdAt: 'desc' },
            select: documentSelect,
        })
    },

    async getForDownload(id: number) {
        const document = await prisma.document.findUnique({
            where: { id },
            select: { originalName: true, mimeType: true, storedName: true },
        })
        if (!document) throw notFoundError('Document')

        return { ...document, fullPath: storedFilePath(document.storedName) }
    },

    // Database row first, then the file: if deleting the file fails,
    // we only leave an unused file, never a row pointing to nothing.
    async remove(id: number) {
        const document = await prisma.document.findUnique({
            where: { id },
            select: { storedName: true },
        })
        if (!document) throw notFoundError('Document')

        await prisma.document.delete({ where: { id } })
        await removeFile(storedFilePath(document.storedName))
    },
}