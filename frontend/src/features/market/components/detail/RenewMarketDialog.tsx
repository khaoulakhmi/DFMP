import { useState } from "react"
import { Box, chakra, Flex, HStack, SimpleGrid, Text } from "@chakra-ui/react"
import { FiInfo } from "react-icons/fi"
import Button from "@/shared/components/atoms/button"
import TextField from "@/shared/components/molecules/Forms/textField"
import Modal from "@/shared/components/molecules/modal"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Market, RenewMarketDTO } from "@/shared/types/market.types"
import { getApiErrorCode } from "@/shared/utils/apiError"
import { useRenewMarket } from "@/shared/hooks/useMarketQueries"
import { addMonthsToDay, formatDuration, formatMarketDate, marketErrorKey, toIsoDay } from "../../market.utils"
import { InfoRow } from "./DetailCard"

type Props = {
    market: Market
    open: boolean
    onClose: () => void
}

type Mode = "months" | "date"

const MAX_MONTHS = 120

/**
 * Renewal: same market, same provider, later end date.
 * Step 1 collects the extension, step 2 asks for explicit confirmation.
 */
const RenewMarketDialog = ({ market, open, onClose }: Props) => {
    const { t } = useI18n()
    const renew = useRenewMarket()

    const [step, setStep] = useState<"form" | "confirm">("form")
    const [mode, setMode] = useState<Mode>("months")
    const [months, setMonths] = useState("12")
    const [newEndDate, setNewEndDate] = useState("")
    const [reference, setReference] = useState("")
    const [decisionDate, setDecisionDate] = useState("")
    const [showErrors, setShowErrors] = useState(false)

    const currentEnd = toIsoDay(market.endDate)
    const monthCount = Number(months)
    const monthsValid = Number.isInteger(monthCount) && monthCount >= 1 && monthCount <= MAX_MONTHS
    const proposedEnd = mode === "months"
        ? (monthsValid && currentEnd ? addMonthsToDay(currentEnd, monthCount) : "")
        : newEndDate
    const dateValid = Boolean(newEndDate) && newEndDate > currentEnd

    const monthsError = mode === "months" && !monthsValid ? t("markets.renew.monthsInvalid", { max: MAX_MONTHS }) : undefined
    const dateError = mode === "date" && !dateValid ? t("markets.renew.dateInvalid", { date: formatMarketDate(market.endDate) }) : undefined
    const isValid = Boolean(proposedEnd) && !monthsError && !dateError

    const reset = () => {
        setStep("form")
        setMode("months")
        setMonths("12")
        setNewEndDate("")
        setReference("")
        setDecisionDate("")
        setShowErrors(false)
    }

    const close = () => {
        if (renew.isPending) return
        reset()
        onClose()
    }

    const submit = async () => {
        const payload: RenewMarketDTO = {
            currentEndDate: currentEnd,
            ...(mode === "months" ? { extensionMonths: monthCount } : { newEndDate }),
            ...(reference.trim() && { reference: reference.trim() }),
            ...(decisionDate && { decisionDate }),
        }

        try {
            const renewed = await renew.mutateAsync({ id: market.id, payload })
            toaster.create({
                title: t("markets.toast.renewed"),
                description: t("markets.renew.successBody", {
                    number: renewed.marketNumber,
                    date: formatMarketDate(renewed.endDate),
                }),
                type: "success",
            })
            reset()
            onClose()
        } catch (error: unknown) {
            toaster.create({
                title: t("markets.toast.renewError"),
                description: t(marketErrorKey(error, "markets.errors.generic")),
                type: "error",
            })
            // The market changed (or became ineligible): go back with fresh data.
            if (getApiErrorCode(error) === "MARKET_CHANGED") setStep("form")
        }
    }

    const modeButton = (value: Mode, label: string) => (
        <chakra.button
            type="button"
            flex="1"
            px={3}
            py={2}
            fontSize="sm"
            fontWeight="medium"
            borderRadius="md"
            bg={mode === value ? "white" : "transparent"}
            color={mode === value ? "primary.700" : "neutral.600"}
            boxShadow={mode === value ? "sm" : "none"}
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
        >
            {label}
        </chakra.button>
    )

    const footer = step === "form" ? (
        <HStack gap={3} justify="flex-end" w="full" wrap="wrap">
            <Box w={{ base: "full", sm: "32" }}>
                <Button type="button" variant="secondary" onClick={close}>{t("common.cancel")}</Button>
            </Box>
            <Box w={{ base: "full", sm: "40" }}>
                <Button
                    type="button"
                    onClick={() => {
                        setShowErrors(true)
                        if (isValid) setStep("confirm")
                    }}
                >
                    {t("markets.renew.review")}
                </Button>
            </Box>
        </HStack>
    ) : (
        <HStack gap={3} justify="flex-end" w="full" wrap="wrap">
            <Box w={{ base: "full", sm: "32" }}>
                <Button type="button" variant="secondary" disabled={renew.isPending} onClick={() => setStep("form")}>
                    {t("common.back")}
                </Button>
            </Box>
            <Box w={{ base: "full", sm: "52" }}>
                <Button type="button" disabled={renew.isPending} onClick={() => void submit()}>
                    {renew.isPending ? t("common.saving") : t("markets.renew.confirm")}
                </Button>
            </Box>
        </HStack>
    )

    return (
        <Modal
            open={open}
            onClose={close}
            size="md"
            title={t("markets.renew.title", { number: market.marketNumber })}
            description={t("markets.renew.description")}
            footer={footer}
        >
            {/* The provider never changes on a renewal. */}
            <Flex gap={2} p={3} mb={5} bg="primary.50" border="1px solid" borderColor="primary.100" borderRadius="md">
                <Box color="primary.700" mt={0.5} flexShrink={0}><FiInfo /></Box>
                <Text fontSize="sm" color="primary.800">
                    {t("markets.renew.sameProvider", { provider: market.provider.company })}
                </Text>
            </Flex>

            {step === "form" ? (
                <Box>
                    <Flex gap={1} p={1} mb={4} bg="neutral.100" borderRadius="lg" role="group" aria-label={t("markets.renew.modeLabel")}>
                        {modeButton("months", t("markets.renew.byMonths"))}
                        {modeButton("date", t("markets.renew.byDate"))}
                    </Flex>

                    {mode === "months" ? (
                        <TextField
                            id="renew-months"
                            type="number"
                            min={1}
                            max={MAX_MONTHS}
                            step={1}
                            label={t("markets.renew.months")}
                            value={months}
                            onChange={event => setMonths(event.target.value)}
                            error={showErrors ? monthsError : undefined}
                            required
                            showRequiredIndicator
                        />
                    ) : (
                        <TextField
                            id="renew-end-date"
                            type="date"
                            min={currentEnd}
                            label={t("markets.renew.newEndDate")}
                            value={newEndDate}
                            onChange={event => setNewEndDate(event.target.value)}
                            error={showErrors ? dateError : undefined}
                            required
                            showRequiredIndicator
                        />
                    )}

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4} mt={4}>
                        <TextField
                            id="renew-reference"
                            label={t("markets.renew.reference")}
                            placeholder={t("markets.renew.referencePlaceholder")}
                            maxLength={100}
                            value={reference}
                            onChange={event => setReference(event.target.value)}
                        />
                        <TextField
                            id="renew-decision-date"
                            type="date"
                            label={t("markets.renew.decisionDate")}
                            value={decisionDate}
                            onChange={event => setDecisionDate(event.target.value)}
                        />
                    </SimpleGrid>

                    <Box mt={5} p={3} bg="neutral.50" border="1px solid" borderColor="neutral.200" borderRadius="md">
                        <InfoRow label={t("markets.renew.currentEnd")} value={formatMarketDate(market.endDate)} />
                        <InfoRow
                            label={t("markets.renew.proposedEnd")}
                            value={proposedEnd ? formatMarketDate(proposedEnd) : "—"}
                        />
                    </Box>
                </Box>
            ) : (
                <Box>
                    <Text fontSize="sm" color="neutral.700" mb={3}>{t("markets.renew.confirmIntro")}</Text>
                    <Box p={3} bg="neutral.50" border="1px solid" borderColor="neutral.200" borderRadius="md">
                        <InfoRow label={t("markets.columns.number")} value={market.marketNumber} />
                        <InfoRow label={t("markets.columns.provider")} value={`${market.provider.company} (${t("markets.renew.unchanged")})`} />
                        <InfoRow label={t("markets.renew.currentEnd")} value={formatMarketDate(market.endDate)} />
                        <InfoRow label={t("markets.renew.proposedEnd")} value={formatMarketDate(proposedEnd)} />
                        <InfoRow label={t("markets.renew.extension")} value={formatDuration(t, currentEnd, proposedEnd)} />
                        {reference.trim() && <InfoRow label={t("markets.renew.reference")} value={reference.trim()} />}
                        {decisionDate && <InfoRow label={t("markets.renew.decisionDate")} value={formatMarketDate(decisionDate)} />}
                    </Box>
                </Box>
            )}
        </Modal>
    )
}

export default RenewMarketDialog
