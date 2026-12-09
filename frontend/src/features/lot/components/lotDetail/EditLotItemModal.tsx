import { lotApi } from "@/api/lot.api"
import Modal from "@/shared/components/molecules/modal"
import TextField from "@/shared/components/molecules/Forms/textField"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import type { LotItem } from "@/shared/types/lot.types"
import { SimpleGrid, Text, VStack } from "@chakra-ui/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import {
    lotItemDraftError,
    lotItemDraftToPayload,
    type LotItemDraft,
} from "./lot-detail.types"

type Props = {
    lotId: number
    item: LotItem
    onClose: () => void
}

const EditLotItemModal = ({ lotId, item, onClose }: Props) => {
    const queryClient = useQueryClient()
    const [draft, setDraft] = useState<LotItemDraft>(() => ({
        quantityMin: String(item.quantityMin),
        quantityMax: String(item.quantityMax),
        evaluationPrice: item.evaluationPrice ?? "",
    }))

    const error = lotItemDraftError(draft)

    const updateMutation = useMutation({
        mutationFn: () => lotApi.updateItem(lotId, item.id, lotItemDraftToPayload(draft)),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["lots"] })
            queryClient.invalidateQueries({ queryKey: ["products"] })
            toaster.create({ title: "Ligne mise à jour", type: "success" })
            onClose()
        },
        onError: () => {
            toaster.create({ title: "Erreur", description: "Impossible de mettre à jour la ligne.", type: "error" })
        },
    })

    const set = (field: keyof LotItemDraft) =>
        (event: React.ChangeEvent<HTMLInputElement>) =>
            setDraft(previous => ({ ...previous, [field]: event.target.value }))

    return (
        <Modal
            open
            onClose={() => { if (!updateMutation.isPending) onClose() }}
            title="Modifier la ligne"
            description={`${item.product.name} (${item.product.unit})`}
            confirmLabel="Enregistrer"
            isConfirmLoading={updateMutation.isPending}
            onConfirm={() => { if (!error) updateMutation.mutate() }}
        >
            <VStack align="stretch" gap={4}>
                <SimpleGrid columns={2} gap={4}>
                    <TextField label="Quantité min" type="number" min={0} value={draft.quantityMin} onChange={set("quantityMin")} />
                    <TextField label="Quantité max" type="number" min={0} value={draft.quantityMax} onChange={set("quantityMax")} />
                </SimpleGrid>
                <TextField
                    label="Estimation unitaire HT (DA)"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Optionnel"
                    value={draft.evaluationPrice}
                    onChange={set("evaluationPrice")}
                />
                {error && <Text fontSize="sm" color="error.600">{error}</Text>}
            </VStack>
        </Modal>
    )
}

export default EditLotItemModal