import { useState } from "react"
import { SimpleGrid, Text } from "@chakra-ui/react"
import TextField from "@/shared/components/molecules/Forms/textField"
import Modal from "@/shared/components/molecules/modal"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Market } from "@/shared/types/market.types"
import { useSetContractPeriod } from "@/shared/hooks/useMarketQueries"
import { formatDuration, marketErrorKey } from "../../market.utils"

type Props = {
    market: Market
    open: boolean
    onClose: () => void
}

// One-time entry of the contract period for a market created before periods existed.
const ContractPeriodDialog = ({ market, open, onClose }: Props) => {
    const { t } = useI18n()
    const setPeriod = useSetContractPeriod()
    const [startDate, setStartDate] = useState("")
    const [endDate, setEndDate] = useState("")
    const [showErrors, setShowErrors] = useState(false)

    const startError = !startDate ? t("validation.required", { field: t("markets.form.startDate") }) : undefined
    const endError = !endDate
        ? t("validation.required", { field: t("markets.form.endDate") })
        : startDate && endDate <= startDate ? t("markets.errors.INVALID_CONTRACT_PERIOD") : undefined

    const close = () => {
        if (setPeriod.isPending) return
        setStartDate("")
        setEndDate("")
        setShowErrors(false)
        onClose()
    }

    const submit = async () => {
        setShowErrors(true)
        if (startError || endError) return

        try {
            await setPeriod.mutateAsync({ id: market.id, payload: { startDate, endDate } })
            toaster.create({ title: t("markets.toast.periodSaved"), description: market.marketNumber, type: "success" })
            close()
        } catch (error: unknown) {
            toaster.create({
                title: t("markets.toast.saveError"),
                description: t(marketErrorKey(error, "markets.errors.generic")),
                type: "error",
            })
        }
    }

    return (
        <Modal
            open={open}
            onClose={close}
            size="md"
            title={t("markets.period.title", { number: market.marketNumber })}
            description={t("markets.period.description")}
            cancelLabel={t("common.cancel")}
            confirmLabel={t("markets.period.confirm")}
            isConfirmLoading={setPeriod.isPending}
            onConfirm={() => void submit()}
        >
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <TextField
                    id="period-start"
                    type="date"
                    label={t("markets.form.startDate")}
                    value={startDate}
                    onChange={event => setStartDate(event.target.value)}
                    error={showErrors ? startError : undefined}
                    required
                    showRequiredIndicator
                />
                <TextField
                    id="period-end"
                    type="date"
                    label={t("markets.form.endDate")}
                    value={endDate}
                    onChange={event => setEndDate(event.target.value)}
                    error={showErrors ? endError : undefined}
                    required
                    showRequiredIndicator
                />
            </SimpleGrid>
            <Text mt={3} fontSize="sm" color="neutral.600">
                {t("markets.form.duration")}: <Text as="span" fontWeight="semibold">{formatDuration(t, startDate, endDate)}</Text>
            </Text>
            <Text mt={3} fontSize="xs" color="warning.700">{t("markets.period.onceWarning")}</Text>
        </Modal>
    )
}

export default ContractPeriodDialog
