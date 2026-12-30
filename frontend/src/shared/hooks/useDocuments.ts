import { documentApi } from "@/api/document.api"
import type { DocumentKind, DocumentTarget } from "@/shared/types/document.types"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

const documentsKey = (target: DocumentTarget) => ["documents", target] as const

export const useDocuments = (target: DocumentTarget) =>
    useQuery({
        queryKey: documentsKey(target),
        queryFn: () => documentApi.list(target),
    })

export const useUploadDocument = (target: DocumentTarget) => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: ({ file, kind }: { file: File; kind: DocumentKind }) =>
            documentApi.upload(target, kind, file),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: documentsKey(target) }),
    })
}

export const useDeleteDocument = (target: DocumentTarget) => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => documentApi.remove(id),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: documentsKey(target) }),
    })
}