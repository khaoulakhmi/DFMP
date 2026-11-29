import { useState } from "react"
import { Text } from "@chakra-ui/react"
import Modal from "@/shared/components/molecules/modal"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import { useI18n } from "@/shared/i18n/useI18n"
import type { TranslationKey } from "@/shared/i18n/translations"
import type { Market } from "@/shared/types/market.types"
import { marketErrorKey } from "@/features/market/market.utils"
import { useDeleteMarket, useUpdateMarketStatus } from "./useMarketQueries"

export type MarketAction = "approve" | "reject" | "delete"

type PendingAction = { action: MarketAction; market: Pick<Market, "id" | "marketNumber"> }

const actionCopy: Record<MarketAction, {
    title: TranslationKey
    body: TranslationKey
    confirm: TranslationKey
    success: TranslationKey
    variant: "primary" | "danger"
}> = {
    approve: {
        title: "markets.confirm.approveTitle",
        body: "markets.confirm.approveBody",
        confirm: "markets.actions.approve",
        success: "markets.toast.approved",
        variant: "primary",
    },
    reject: {
        title: "markets.confirm.rejectTitle",
        body: "markets.confirm.rejectBody",
        confirm: "markets.actions.reject",
        success: "markets.toast.rejected",
        variant: "danger",
    },
    delete: {
        title: "markets.confirm.deleteTitle",
        body: "markets.confirm.deleteBody",
        confirm: "markets.actions.delete",
        success: "markets.toast.deleted",
        variant: "danger",
    },
}

type Options = {
    onDeleted?: () => void
}

/**
 * Approve / reject / delete with a confirmation dialog. Render `dialog`
 * once and call `request(action, market)` from any button or menu item.
 */
export const useMarketActions = ({ onDeleted }: Options = {}) => {
    const { t } = useI18n()
    const [pending, setPending] = useState<PendingAction | null>(null)
    const statusMutation = useUpdateMarketStatus()
    const deleteMutation = useDeleteMarket()
    const isWorking = statusMutation.isPending || deleteMutation.isPending

    const close = () => {
        if (!isWorking) setPending(null)
    }

    const confirm = async () => {
        if (!pending) return
        const { action, market } = pending
        const copy = actionCopy[action]

        try {
            if (action === "delete") {
                await deleteMutation.mutateAsync(market.id)
            } else {
                await statusMutation.mutateAsync({
                    id: market.id,
                    status: action === "approve" ? "APPROVED" : "REJECTED",
                })
            }

            toaster.create({
                title: t(copy.success),
                description: market.marketNumber,
                type: "success",
            })
            setPending(null)
            if (action === "delete") onDeleted?.()
        } catch (error: unknown) {
            toaster.create({
                title: t("markets.toast.actionError"),
                description: t(marketErrorKey(error, "markets.errors.generic")),
                type: "error",
            })
            setPending(null)
        }
    }

    const copy = pending ? actionCopy[pending.action] : null

    const dialog = (
        <Modal
            open={pending !== null}
            onClose={close}
            size="sm"
            title={copy && pending ? t(copy.title, { number: pending.market.marketNumber }) : ""}
            cancelLabel={t("common.cancel")}
            confirmLabel={copy ? t(copy.confirm) : ""}
            confirmVariant={copy?.variant ?? "primary"}
            isConfirmLoading={isWorking}
            onConfirm={() => void confirm()}
        >
            {copy && <Text fontSize="sm" color="neutral.700">{t(copy.body)}</Text>}
        </Modal>
    )

    return {
        request: (action: MarketAction, market: PendingAction["market"]) => setPending({ action, market }),
        dialog,
        isWorking,
    }
}
