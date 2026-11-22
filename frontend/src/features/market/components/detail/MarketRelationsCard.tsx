import { Box, Flex, Link, SimpleGrid, Text } from "@chakra-ui/react"
import { Link as RouterLink } from "react-router-dom"
import { useI18n } from "@/shared/i18n/useI18n"
import type { LinkedMarket, Market } from "@/shared/types/market.types"
import { formatMarketDate } from "../../market.utils"
import MarketStatusBadge from "../MarketStatusBadge"
import { DetailCard } from "./DetailCard"

type Props = {
    market: Market
}

const LinkedMarketRow = ({ label, linked, note }: { label: string; linked: LinkedMarket; note: string }) => {
    const { t } = useI18n()

    return (
        <Box p={4} bg="neutral.50" border="1px solid" borderColor="neutral.200" borderRadius="lg">
            <Text fontSize="xs" fontWeight="semibold" color="neutral.500" textTransform="uppercase" letterSpacing="wide">
                {label}
            </Text>
            <Flex align="center" gap={3} mt={1} wrap="wrap">
                <Link asChild color="primary.700" fontWeight="semibold">
                    <RouterLink to={`/markets/${linked.id}`}>{linked.marketNumber}</RouterLink>
                </Link>
                <MarketStatusBadge status={linked.status} />
            </Flex>
            <Text fontSize="sm" color="neutral.700" mt={1}>{linked.provider.company}</Text>
            <Text fontSize="xs" color="neutral.500">
                {linked.startDate
                    ? t("markets.relations.period", {
                        start: formatMarketDate(linked.startDate),
                        end: formatMarketDate(linked.endDate),
                    })
                    : t("markets.lifecycle.PERIOD_NOT_SET")}
            </Text>
            <Text fontSize="xs" color="neutral.500" mt={2}>{note}</Text>
        </Box>
    )
}

// Predecessor / replacement links. A replacement is a separate contract, never a renewal.
const MarketRelationsCard = ({ market }: Props) => {
    const { t } = useI18n()

    if (!market.predecessor && !market.successor) return null

    return (
        <DetailCard title={t("markets.relations.title")}>
            <SimpleGrid columns={{ base: 1, md: market.predecessor && market.successor ? 2 : 1 }} gap={4}>
                {market.predecessor && (
                    <LinkedMarketRow
                        label={t("markets.relations.replaces")}
                        linked={market.predecessor}
                        note={t("markets.relations.replacesNote")}
                    />
                )}
                {market.successor && (
                    <LinkedMarketRow
                        label={t("markets.relations.replacedBy")}
                        linked={market.successor}
                        note={t("markets.relations.replacedByNote")}
                    />
                )}
            </SimpleGrid>
        </DetailCard>
    )
}

export default MarketRelationsCard
