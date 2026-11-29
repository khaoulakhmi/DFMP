import { Link, Text } from "@chakra-ui/react"
import { Link as RouterLink } from "react-router-dom"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Market } from "@/shared/types/market.types"
import { useHasRole, useMarketLot } from "@/shared/hooks/useMarketQueries"
import { formatAmount, SPECIFICATION_VIEWER_ROLES, specificationLabel } from "../../market.utils"
import { DetailCard, InfoRow, InlineError } from "./DetailCard"

type Props = {
    lot: Market["lot"]
}

const MarketLotCard = ({ lot }: Props) => {
    const { t } = useI18n()
    const details = useMarketLot(lot.id)
    const canViewSpecification = useHasRole(SPECIFICATION_VIEWER_ROLES)
    const full = details.data
    const isLoading = details.isLoading
    const specification = full?.specifications ?? null

    const specificationValue = !full
        ? "—"
        : specification
        ? canViewSpecification
            ? (
                <Link asChild color="primary.700" fontWeight="semibold">
                    <RouterLink to={`/specifications/${specification.id}`}>
                        {specificationLabel(t, specification)}
                    </RouterLink>
                </Link>
            )
            : specificationLabel(t, specification)
        : <Text as="span" color="neutral.500">{t("markets.detail.noSpecification")}</Text>

    return (
        <DetailCard
            title={t("markets.detail.lot")}
            action={(
                <Link asChild fontSize="sm" fontWeight="semibold" color="primary.700">
                    <RouterLink to={`/lots/${lot.id}`}>{t("markets.detail.viewLot")} →</RouterLink>
                </Link>
            )}
        >
            <InfoRow label={t("markets.columns.lot")} value={lot.name} />
            <InfoRow label={t("markets.detail.designation")} value={full?.designation?.name ?? "—"} isLoading={isLoading} />
            <InfoRow label={t("markets.detail.specification")} value={specificationValue} isLoading={isLoading} />
            <InfoRow
                label={t("markets.detail.products")}
                value={full?.products ? t("markets.detail.productCount", { count: full.products.length }) : "—"}
                isLoading={isLoading}
            />
            {specification && (
                <>
                    <InfoRow label={t("markets.detail.minAmount")} value={formatAmount(specification.minAmount)} />
                    <InfoRow label={t("markets.detail.maxAmount")} value={formatAmount(specification.maxAmount)} />
                </>
            )}

            {details.isError && (
                <InlineError
                    message={t("markets.detail.lotError")}
                    retryLabel={t("common.retry")}
                    onRetry={() => void details.refetch()}
                />
            )}
        </DetailCard>
    )
}

export default MarketLotCard
