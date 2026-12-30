import { documentApi } from "@/api/document.api"
import Button from "@/shared/components/atoms/button"
import Modal from "@/shared/components/molecules/modal"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import {
    useDeleteDocument,
    useDocuments,
    useUploadDocument,
} from "@/shared/hooks/useDocuments"
import type { TranslationKey } from "@/shared/i18n/translations"
import { useI18n } from "@/shared/i18n/useI18n"
import {
    ACCEPTED_DOCUMENT_TYPES,
    MAX_DOCUMENT_BYTES,
    type DocumentKind,
    type DocumentTarget,
    type StoredDocument,
} from "@/shared/types/document.types"
import { getApiErrorCode } from "@/shared/utils/apiError"
import { formatFileSize, openBlob, saveBlob } from "@/shared/utils/file"
import { Box, Flex, NativeSelect, Spinner, Stack, Text } from "@chakra-ui/react"
import { useRef, useState, type ChangeEvent } from "react"

type Props = {
    target: DocumentTarget
    // Kinds the user can choose when uploading; the first is the default.
    kinds: DocumentKind[]
    canManage: boolean
}

const KIND_LABELS: Record<DocumentKind, TranslationKey> = {
    SPECIFICATION: "documents.kind.SPECIFICATION",
    CONTRACT: "documents.kind.CONTRACT",
    RENEWAL: "documents.kind.RENEWAL",
    OTHER: "documents.kind.OTHER",
}

// API error code → message the user understands.
const ERROR_LABELS: Record<string, TranslationKey> = {
    DOCUMENT_TOO_LARGE: "documents.errors.tooLarge",
    DOCUMENT_TYPE_NOT_ALLOWED: "documents.errors.typeNotAllowed",
    DOCUMENT_CONTENT_INVALID: "documents.errors.contentInvalid",
    DOCUMENT_KIND_INVALID: "documents.errors.kindInvalid",
}

const DocumentsCard = ({ target, kinds, canManage }: Props) => {
    const { t, language } = useI18n()
    const inputRef = useRef<HTMLInputElement>(null)
    const [kind, setKind] = useState<DocumentKind>(kinds[0] ?? "OTHER")
    const [toDelete, setToDelete] = useState<StoredDocument | null>(null)
    const [busyId, setBusyId] = useState<number | null>(null)

    const { data: documents = [], isLoading, isError } = useDocuments(target)
    const uploadMutation = useUploadDocument(target)
    const deleteMutation = useDeleteDocument(target)

    const showError = (error: unknown) => {
        const code = getApiErrorCode(error)
        const key = code ? ERROR_LABELS[code] : undefined
        toaster.create({
            title: t("documents.errors.title"),
            description: t(key ?? "documents.errors.generic"),
            type: "error",
        })
    }

    const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        // Empty the input, so choosing the same file again still triggers onChange.
        event.target.value = ""
        if (!file) return

        // Checked here to avoid sending 20+ MB for nothing; the API checks again.
        if (file.size > MAX_DOCUMENT_BYTES) {
            toaster.create({
                title: t("documents.errors.title"),
                description: t("documents.errors.tooLarge"),
                type: "error",
            })
            return
        }

        uploadMutation.mutate(
            { file, kind },
            {
                onSuccess: () =>
                    toaster.create({
                        title: t("documents.uploaded"),
                        description: file.name,
                        type: "success",
                    }),
                onError: showError,
            },
        )
    }

    const fetchFile = async (document: StoredDocument, inline: boolean) => {
        setBusyId(document.id)
        try {
            const blob = await documentApi.getFile(document.id, inline)
            if (inline) openBlob(blob)
            else saveBlob(blob, document.originalName)
        } catch (error: unknown) {
            showError(error)
        } finally {
            setBusyId(null)
        }
    }

    return (
        <Box
            as="section"
            bg="white"
            border="1px solid"
            borderColor="neutral.200"
            borderRadius="xl"
            boxShadow="sm"
            p={{ base: 4, md: 6 }}
            mt={6}
        >
            <Flex justify="space-between" align="center" gap={3} mb={4} wrap="wrap">
                <Text as="h2" fontSize="md" fontWeight="semibold" color="neutral.900">
                    {t("documents.title")}
                </Text>

                {canManage && (
                    <Flex gap={2} align="center">
                        {kinds.length > 1 && (
                            <NativeSelect.Root size="sm" width="auto">
                                <NativeSelect.Field
                                    aria-label={t("documents.kindLabel")}
                                    value={kind}
                                    onChange={(event) =>
                                        setKind(event.target.value as DocumentKind)
                                    }
                                >
                                    {kinds.map((option) => (
                                        <option key={option} value={option}>
                                            {t(KIND_LABELS[option])}
                                        </option>
                                    ))}
                                </NativeSelect.Field>
                                <NativeSelect.Indicator />
                            </NativeSelect.Root>
                        )}
                        <Button
                            type="button"
                            size="sm"
                            disabled={uploadMutation.isPending}
                            onClick={() => inputRef.current?.click()}
                        >
                            {uploadMutation.isPending
                                ? t("documents.uploading")
                                : t("documents.add")}
                        </Button>
                        <input
                            ref={inputRef}
                            type="file"
                            accept={ACCEPTED_DOCUMENT_TYPES}
                            hidden
                            onChange={handleFile}
                        />
                    </Flex>
                )}
            </Flex>

            {isLoading ? (
                <Spinner color="primary.500" />
            ) : isError ? (
                <Text fontSize="sm" color="error.600">
                    {t("documents.loadError")}
                </Text>
            ) : documents.length === 0 ? (
                <Text fontSize="sm" color="neutral.600">
                    {t("documents.empty")}
                </Text>
            ) : (
                <Stack gap={3}>
                    {documents.map((document) => (
                        <Flex
                            key={document.id}
                            direction={{ base: "column", md: "row" }}
                            justify="space-between"
                            align={{ base: "start", md: "center" }}
                            gap={2}
                            p={3}
                            border="1px solid"
                            borderColor="neutral.100"
                            borderRadius="lg"
                        >
                            <Box minW={0}>
                                <Text fontWeight="medium" color="neutral.900" truncate>
                                    {document.originalName}
                                </Text>
                                <Text fontSize="xs" color="neutral.600">
                                    {t(KIND_LABELS[document.kind])} ·{" "}
                                    {formatFileSize(document.size)} ·{" "}
                                    {new Date(document.createdAt).toLocaleDateString(language)} ·{" "}
                                    {document.uploadedBy.name}
                                </Text>
                            </Box>

                            <Flex gap={2} flexShrink={0}>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    disabled={busyId === document.id}
                                    onClick={() => void fetchFile(document, true)}
                                >
                                    {t("documents.open")}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    disabled={busyId === document.id}
                                    onClick={() => void fetchFile(document, false)}
                                >
                                    {t("documents.download")}
                                </Button>
                                {canManage && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="danger"
                                        onClick={() => setToDelete(document)}
                                    >
                                        {t("common.delete")}
                                    </Button>
                                )}
                            </Flex>
                        </Flex>
                    ))}
                </Stack>
            )}

            <Modal
                open={toDelete !== null}
                onClose={() => {
                    if (!deleteMutation.isPending) setToDelete(null)
                }}
                title={t("documents.deleteTitle")}
                confirmLabel={t("common.delete")}
                isConfirmLoading={deleteMutation.isPending}
                onConfirm={() => {
                    if (!toDelete) return
                    deleteMutation.mutate(toDelete.id, {
                        onSuccess: () => setToDelete(null),
                        onError: showError,
                    })
                }}
            >
                <Text fontSize="sm" color="neutral.700">
                    {t("documents.deleteConfirm", {
                        name: toDelete?.originalName ?? "",
                    })}
                </Text>
            </Modal>
        </Box>
    )
}

export default DocumentsCard