import { Box } from "@chakra-ui/react"
import LotSelect from "@/shared/components/molecules/Forms/LotSelect"
import ProviderSelect from "@/shared/components/molecules/Forms/ProviderSelect"
import { useI18n } from "@/shared/i18n/useI18n"

type Props = {
    providerId: string | undefined
    lotId: number | undefined
    onProviderChange: (providerId: string | undefined) => void
    onLotChange: (lotId: number | undefined) => void
}

// Supplier and lot filters, shown next to the table search box.
const MarketFilters = ({ providerId, lotId, onProviderChange, onLotChange }: Props) => {
    const { t } = useI18n()

    return (
        <>
            <Box w={{ base: "full", sm: "56" }}>
                <ProviderSelect
                    value={providerId}
                    placeholder={t("markets.filters.allProviders")}
                    clearable
                    onChange={provider => onProviderChange(provider?.id)}
                />
            </Box>
            <Box w={{ base: "full", sm: "56" }}>
                <LotSelect
                    value={lotId}
                    placeholder={t("markets.filters.allLots")}
                    clearable
                    onChange={lot => onLotChange(lot?.id)}
                />
            </Box>
        </>
    )
}

export default MarketFilters
