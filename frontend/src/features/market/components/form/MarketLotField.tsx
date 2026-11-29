import { Box, Flex, Link, Spinner, Text } from "@chakra-ui/react"
import { FiAlertTriangle, FiFileText } from "react-icons/fi"
import { Controller, type Control } from "react-hook-form"
import { Link as RouterLink } from "react-router-dom"
import LotSelect from "@/shared/components/molecules/Forms/LotSelect"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Lot } from "@/shared/types/lot.types"
import { useEligibleLotCount } from "@/shared//hooks/useMarketQueries"
import { formatAmount, specificationLabel } from "../../market.utils"
import { InfoRow } from "../detail/DetailCard"
import type { MarketFormValues } from "./marketForm.types"

type Props = {
    control: Control<MarketFormValues>
    error: string | undefined
    selectedLot: Lot | null
    onLotChange: (lot: Lot | null) => void
}

// Shown instead of the picker when no lot can receive a market.
const NoEligibleLots = () => {
    const { t } = useI18n()

    return (
        <Flex
            role="alert"
            gap={3} p={4}
            bg="warning.50" border="1px solid" borderColor="warning.200" borderRadius="lg"
        >
            <Box color="warning.700" mt={0.5} flexShrink={0}><FiAlertTriangle /></Box>
            <Box>
                <Text fontSize="sm" fontWeight="semibold" color="warning.800">{t("markets.form.noEligibleLotsTitle")}</Text>
                <Text fontSize="sm" color="warning.800" mt={1}>{t("markets.form.noEligibleLotsBody")}</Text>
                <Link asChild mt={2} display="inline-block" fontSize="sm" fontWeight="semibold" color="primary.700">
                    <RouterLink to="/lots">{t("markets.form.goToLots")} →</RouterLink>
                </Link>
            </Box>
        </Flex>
    )
}

export const SelectedSpecification = ({ lot }: { lot: Lot }) => {
    const { t } = useI18n()
    const specification = lot.specifications

    if (!specification) return null

    return (
        <Box
            mt={3} p={4}
            bg="primary.50" border="1px solid" borderColor="primary.100" borderRadius="lg"
            aria-label={t("markets.form.specificationTitle")}
            role="group"
        >
            <Flex align="center" gap={2} mb={2} color="primary.800">
                <FiFileText />
                <Text fontSize="sm" fontWeight="semibold">{t("markets.form.specificationTitle")}</Text>
            </Flex>
            <InfoRow label={t("markets.detail.specification")} value={specificationLabel(t, specification)} />
            {lot.designation && <InfoRow label={t("markets.detail.designation")} value={lot.designation.name} />}
            <InfoRow label={t("markets.detail.minAmount")} value={formatAmount(specification.minAmount)} />
            <InfoRow label={t("markets.detail.maxAmount")} value={formatAmount(specification.maxAmount)} />
            {specification.visaNumber && (
                <InfoRow label={t("markets.form.specificationVisa")} value={specification.visaNumber} />
            )}
        </Box>
    )
}

/**
 * Lot picker that only offers lots linked to a Cahier de Charge, with the
 * selected lot's Cahier de Charge shown below it.
 */
const MarketLotField = ({ control, error, selectedLot, onLotChange }: Props) => {
    const { t } = useI18n()
    const eligible = useEligibleLotCount()

    if (eligible.isLoading) {
        return <Flex py={3} gap={2} align="center"><Spinner size="sm" color="primary.500" /><Text fontSize="sm" color="neutral.500">{t("common.loadingData")}</Text></Flex>
    }

    if (eligible.data === 0) {
        return <NoEligibleLots />
    }

    return (
        <Box>
            <Controller
                control={control}
                name="lotId"
                rules={{ required: t("validation.required", { field: t("markets.form.lot") }) }}
                render={({ field }) => (
                    <LotSelect
                        label={t("markets.form.lot")}
                        placeholder={t("markets.form.lotPlaceholder")}
                        helper={t("markets.form.lotHelper")}
                        error={error}
                        required
                        showRequiredIndicator
                        onlyWithSpecification
                        value={field.value}
                        selectedItem={selectedLot}
                        onBlur={field.onBlur}
                        onChange={lot => {
                            field.onChange(lot?.id ?? null)
                            onLotChange(lot)
                        }}
                    />
                )}
            />
            {eligible.isError && (
                <Text mt={2} fontSize="xs" color="error.600">{t("markets.form.eligibleError")}</Text>
            )}
            {selectedLot && <SelectedSpecification lot={selectedLot} />}
        </Box>
    )
}

export default MarketLotField
