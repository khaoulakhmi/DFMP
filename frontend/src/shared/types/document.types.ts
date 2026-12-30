export type DocumentKind = "SPECIFICATION" | "CONTRACT" | "RENEWAL" | "OTHER"

// A document belongs to exactly one of the two.
export type DocumentTarget = { specificationsId: number } | { marketId: number }

// Not called "Document": that name already exists in the browser
// (the global `document` object), and mixing them up causes strange errors.
export type StoredDocument = {
    id: number
    kind: DocumentKind
    originalName: string
    mimeType: string
    size: number
    specificationsId: number | null
    marketId: number | null
    createdAt: string
    uploadedBy: { id: string; name: string }
}

export const ACCEPTED_DOCUMENT_TYPES = ".pdf,.jpg,.jpeg,.png"
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024