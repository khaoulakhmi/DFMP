import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { RequestHandler } from 'express'
import multer from 'multer'
import { env } from '../config/env'
import { AppError } from '../utils/AppError'
import { file } from 'zod/v4/mini'

// Absolute path of the folder (the Docker volume in production).
export const uploadRoot = path.resolve(env.uploadDir)
fs.mkdirSync(uploadRoot, { recursive: true })

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024 // 20 MB

// Allowed types, and the extension we give the file on disk.
export const EXTENSION_BY_MIME: Record<string, string> = {
    'application/pdf': '.pdf',
    'image/jpeg': '.jpg',
    'image/png': '.png',
}

const isAllowedMime = (mime: string) =>
    Object.prototype.hasOwnProperty.call(EXTENSION_BY_MIME, mime)
const storage = multer.diskStorage({
    destination: uploadRoot,
    // Never use the user's file name on disk: random name + our extension.
    filename: (_req, file, cb) => {
        cb(null, `${randomUUID()}${EXTENSION_BY_MIME[file.mimetype]}`)
    },
})

const upload = multer({
    storage,
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 5 },
    fileFilter: (_req, file, cb) => {
        file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8')
        
        if (isAllowedMime(file.mimetype)) {
            cb(null, true)
            return
        }
        cb(new AppError({
            statusCode: 415,
            code: 'DOCUMENT_TYPE_NOT_ALLOWED',
            message: 'Only PDF, JPG and PNG files are allowed',
        }))
    },
})

// Receives ONE file in the form field "file" and turns multer errors
// into our AppError codes.
export const uploadSingleDocument: RequestHandler = (req, res, next) => {
    upload.single('file')(req, res, (error: unknown) => {
        if (error instanceof multer.MulterError) {
            if (error.code === 'LIMIT_FILE_SIZE') {
                next(new AppError({
                    statusCode: 413,
                    code: 'DOCUMENT_TOO_LARGE',
                    message: 'The file is larger than 20 MB',
                }))
                return
            }
            next(new AppError({
                statusCode: 400,
                code: 'UPLOAD_INVALID',
                message: 'Invalid upload',
            }))
            return
        }
        if (error) {
            next(error)
            return
        }
        if (!req.file) {
            next(new AppError({
                statusCode: 400,
                code: 'DOCUMENT_FILE_REQUIRED',
                message: 'A file is required',
            }))
            return
        }
        next()
    })
}