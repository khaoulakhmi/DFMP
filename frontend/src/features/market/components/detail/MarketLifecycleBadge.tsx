import { HStack } from "@chakra-ui/react"
import Badge from "@/shared/components/atoms/badge"
import { useI18n } from "@/shared/i18n/useI18n"
import type { MarketLifecycle } from "@/shared/types/market.types"
import { lifecycleConfig } from "../../market.utils"

type Props = {
    lifecycle: MarketLifecycle
    size?: "sm" | "md"
}

// Contract lifecycle (active, expiring, replaced...) plus a "renewed" marker.
const MarketLifecycleBadge = ({ lifecycle, size = "sm" }: Props) => {
    const { t } = useI18n()
    const config = lifecycleConfig[lifecycle.status]

    return (
        <HStack gap={2} flexWrap="wrap">
            <Badge label={t(config.label)} variant={config.variant} tone="outline" size={size} />
            {lifecycle.renewalCount > 0 && (
                <Badge
                    label={t("markets.lifecycle.renewedCount", { count: lifecycle.renewalCount })}
                    variant="primary"
                    tone="outline"
                    size={size}
                />
            )}
        </HStack>
    )
}

export default MarketLifecycleBadge
