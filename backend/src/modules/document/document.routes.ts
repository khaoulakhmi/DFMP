import { Router } from 'express'
import { authenticate } from '../../middlewares/auth.middleware'
import {
    canManageProcurement,
    canReadProcurement,
} from '../../middlewares/permissions'
import { validate } from '../../middlewares/validate.middleware'
import { uploadSingleDocument } from '../../middlewares/upload.middleware'
import { DocumentController } from './document.controller'
import { documentIdSchema, listDocumentsSchema } from './document.validation'

const documentRouter = Router()

documentRouter.use(authenticate)

// Every role can list and download.
documentRouter.get(
    '/',
    canReadProcurement,
    validate(listDocumentsSchema),
    DocumentController.list,
)

documentRouter.get(
    '/:id/download',
    canReadProcurement,
    validate(documentIdSchema),
    DocumentController.download,
)

// Only Admin + Sales can upload or delete.
// The role check comes BEFORE multer: a Finance user's file never reaches the disk.
documentRouter.post(
    '/',
    canManageProcurement,
    uploadSingleDocument,
    DocumentController.upload,
)

documentRouter.delete(
    '/:id',
    canManageProcurement,
    validate(documentIdSchema),
    DocumentController.remove,
)

export default documentRouter