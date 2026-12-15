import { specificationApi } from "@/api/specification.api"
import Modal from "@/shared/components/molecules/modal"
import TextField from "@/shared/components/molecules/Forms/textField"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import type { PublishSpecificationDTO, Specification } from "@/shared/types/specification.types"
import { SimpleGrid, Text, VStack } from "@chakra-ui/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { optionalDate, optionalString } from "../specification.utils"

type Props = {
    specification: Specification
    onClose: () => void
}

type Draft = Record<keyof PublishSpecificationDTO, string>

const emptyDraft: Draft = {
    arabicJournal: "", arabicDate: "", frenchJournal: "", frenchDate: "",
    arabicOnlineJournal: "", frenchOnlineJournal: "",
}

// Same rule as the backend: at least one printed newspaper with its date.
const hasOneNewspaper = (draft: Draft) =>
    Boolean(draft.arabicJournal.trim() && draft.arabicDate) || Boolean(draft.frenchJournal.trim() && draft.frenchDate)

const PublishSpecificationModal = ({ specification, onClose }: Props) => {
    const queryClient = useQueryClient()
    const [draft, setDraft] = useState<Draft>(emptyDraft)
    const round = (specification.publications?.length ?? 0) + 1

    const publishMutation = useMutation({
        mutationFn: () => specificationApi.publish(specification.id, {
            arabicJournal: optionalString(draft.arabicJournal),
            arabicDate: optionalDate(draft.arabicDate),
            frenchJournal: optionalString(draft.frenchJournal),
            frenchDate: optionalDate(draft.frenchDate),
            arabicOnlineJournal: optionalString(draft.arabicOnlineJournal),
            frenchOnlineJournal: optionalString(draft.frenchOnlineJournal),
        }),
        onSuccess: (updated) => {
            queryClient.setQueryData(["specifications", String(specification.id)], updated)
            queryClient.invalidateQueries({ queryKey: ["specifications"] })
            toaster.create({ title: "Cahier publié", description: `Publication n° ${round} enregistrée.`, type: "success" })
            onClose()
        },
        onError: () => {
            toaster.create({ title: "Erreur", description: "Impossible de publier le cahier.", type: "error" })
        },
    })

    const set = (field: keyof Draft) => (event: React.ChangeEvent<HTMLInputElement>) =>
        setDraft(previous => ({ ...previous, [field]: event.target.value }))

    return (
        <Modal
            open
            onClose={() => { if (!publishMutation.isPending) onClose() }}
            title={round === 1 ? "Publier le cahier" : `Republier le cahier (n° ${round})`}
            description="Journaux papier et électroniques. Au moins un journal papier avec sa date."
            confirmLabel="Publier"
            isConfirmLoading={publishMutation.isPending}
            onConfirm={() => { if (hasOneNewspaper(draft)) publishMutation.mutate() }}
        >
            <VStack align="stretch" gap={4}>
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                    <TextField label="Journal arabe" value={draft.arabicJournal} onChange={set("arabicJournal")} />
                    <TextField label="Date (arabe)" type="date" value={draft.arabicDate} onChange={set("arabicDate")} />
                    <TextField label="Journal français" value={draft.frenchJournal} onChange={set("frenchJournal")} />
                    <TextField label="Date (français)" type="date" value={draft.frenchDate} onChange={set("frenchDate")} />
                    <TextField label="Journal électronique arabe" value={draft.arabicOnlineJournal} onChange={set("arabicOnlineJournal")} />
                    <TextField label="Journal électronique français" value={draft.frenchOnlineJournal} onChange={set("frenchOnlineJournal")} />
                </SimpleGrid>
                {!hasOneNewspaper(draft) && (
                    <Text fontSize="sm" color="neutral.600">
                        Renseignez au moins un journal papier (arabe ou français) avec sa date.
                    </Text>
                )}
            </VStack>
        </Modal>
    )
}

export default PublishSpecificationModal