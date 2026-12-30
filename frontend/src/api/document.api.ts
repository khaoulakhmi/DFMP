import type {
    DocumentKind,
    DocumentTarget,
    StoredDocument,
} from "@/shared/types/document.types"
import api from "./axios"

export const documentApi = {
    list: async (target: DocumentTarget): Promise<StoredDocument[]> => {
        const { data } = await api.get<StoredDocument[]>("/documents", {
            params: target,
        })
        return data
    },

    upload: async (
        target: DocumentTarget,
        kind: DocumentKind,
        file: File,
    ): Promise<StoredDocument> => {
        const form = new FormData()
        form.append("kind", kind)
        for (const [key, value] of Object.entries(target)) {
            form.append(key, String(value))
        }
        form.append("file", file) // last: the fields arrive before the file

        const { data } = await api.post<StoredDocument>("/documents", form, {
            // Our axios instance sends JSON by default (see axios.ts).
            headers: { "Content-Type": "multipart/form-data" },
        })
        return data
    },

    // The file as a Blob: goes through axios, so an expired session
    // is refreshed like for any other call.
    getFile: async (id: number, inline = false): Promise<Blob> => {
        const { data } = await api.get<Blob>(`/documents/${id}/download`, {
            params: inline ? { inline: 1 } : undefined,
            responseType: "blob",
        })
        return data
    },

    remove: async (id: number): Promise<void> => {
        await api.delete(`/documents/${id}`)
    },
}