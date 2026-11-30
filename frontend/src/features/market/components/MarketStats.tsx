import { Box, Flex, SimpleGrid, Skeleton, Text } from "@chakra-ui/react"
import Button from "@/shared/components/atoms/button"
import { useI18n } from "@/shared/i18n/useI18n"
import { MARKET_STATUSES, marketStatusConfig } from "../market.utils"
import type { MarketCounts } from "@/shared/hooks/useMarketQueries"

type Props = {
    counts: MarketCounts
    isLoading: boolean
    isError: boolean
    onRetry: () => void
}

type StatCardProps = {
    label: string
    value: number | undefined
    caption: string
    color: string
    isLoading: boolean
}

const StatCard = ({ label, value, caption, color, isLoading }: StatCardProps) => (
    <Box bg="white" border="1px solid" borderColor="neutral.200" borderRadius="xl" boxShadow="sm" px={5} py={4}>
        <Text fontSize="sm" color="neutral.600">{label}</Text>
        <Skeleton loading={isLoading} mt={1} minH="10" w={isLoading ? "16" : "auto"}>
            <Text fontSize="3xl" fontWeight="bold" lineHeight="short" color={color}>
                {value ?? "—"}
            </Text>
        </Skeleton>
        <Text fontSize="xs" color="neutral.500" mt={1}>{caption}</Text>
    </Box>
)

const MarketStats = ({ counts, isLoading, isError, onRetry }: Props) => {
    const { t } = useI18n()
    const total = counts.ALL

    const shareOf = (value: number | undefined) =>
        total && value !== undefined
            ? t("markets.stats.share", { percent: Math.round((value / total) * 100) })
            : t("markets.stats.shareEmpty")

    if (isError) {
        return (
            <Flex
                p={4} gap={3} bg="error.50" border="1px solid" borderColor="error.200" borderRadius="xl"
                align={{ base: "stretch", sm: "center" }} justify="space-between" direction={{ base: "column", sm: "row" }}
            >
                <Text fontSize="sm" color="error.600">{t("markets.stats.error")}</Text>
                <Box w={{ base: "full", sm: "32" }}>
                    <Button type="button" variant="secondary" size="sm" onClick={onRetry}>{t("common.retry")}</Button>
                </Box>
            </Flex>
        )
    }

    return (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
            <StatCard
                label={t("markets.stats.total")}
                value={total}
                caption={t("markets.stats.totalHint")}
                color="neutral.900"
                isLoading={isLoading}
            />
            {MARKET_STATUSES.map(status => (
                <StatCard
                    key={status}
                    label={t(marketStatusConfig[status].group)}
                    value={counts[status]}
                    caption={shareOf(counts[status])}
                    color={marketStatusConfig[status].color}
                    isLoading={isLoading}
                />
            ))}
        </SimpleGrid>
    )
}

export default MarketStats
