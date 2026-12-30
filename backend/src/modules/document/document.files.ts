import fs from 'node:fs/promises'
import path from 'node:path'
import { uploadRoot } from '../../middlewares/upload.middleware'

// First bytes ("magic numbers") of each allowed type.
const SIGNATURES: Record<string, number[]> = {
    'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d], // "%PDF-"
    'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    'image/jpeg': [0xff, 0xd8, 0xff],
}

// basename() removes any folder part, so a bad storedName
// can never point outside the uploads folder.
export const storedFilePath = (storedName: string) =>
    path.join(uploadRoot, path.basename(storedName))

// True when the file really starts like a PDF / PNG / JPEG.
export const hasValidSignature = async (fullPath: string, mime: string) => {
    const expected = SIGNATURES[mime]
    if (!expected) return false

    const handle = await fs.open(fullPath, 'r')
    try {
        const buffer = Buffer.alloc(expected.length)
        const { bytesRead } = await handle.read(buffer, 0, expected.length, 0)
        return (
            bytesRead === expected.length &&
            expected.every((byte, index) => buffer[index] === byte)
        )
    } finally {
        await handle.close()
    }
}

// force: true = no error if the file is already gone.
export const removeFile = async (fullPath: string) => {
    await fs.rm(fullPath, { force: true })
}