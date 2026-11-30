import { Box, chakra, HStack } from "@chakra-ui/react"
import { useI18n } from "@/shared/i18n/useI18n"
import type { MarketStatus } from "@/shared/types/market.types"
import type { MarketCounts } from "@/shared/hooks/useMarketQueries"
import { MARKET_STATUSES, marketStatusConfig } from "../market.utils"

type Props = {
    value: MarketStatus | undefined
    counts: MarketCounts
    onChange: (status: MarketStatus | undefined) => void
}

const MarketStatusTabs = ({ value, counts, onChange }: Props) => {
    const { t } = useI18n()

    const tabs = [
        { key: "ALL", status: undefined, label: t("markets.tabs.all"), count: counts.ALL },
        ...MARKET_STATUSES.map(status => ({
            key: status,
            status,
            label: t(marketStatusConfig[status].group),
            count: counts[status],
        })),
    ]

    return (
        <HStack
            role="tablist"
            aria-label={t("markets.tabs.label")}
            gap={{ base: 4, md: 6 }}
            borderBottom="1px solid"
            borderColor="neutral.200"
            overflowX="auto"
        >
            {tabs.map(tab => {
                const selected = value === tab.status

                return (
                    <chakra.button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        display="inline-flex"
                        alignItems="center"
                        gap={2}
                        px={1}
                        py={3}
                        mb="-1px"
                        flexShrink={0}
                        fontSize="sm"
                        fontWeight={selected ? "semibold" : "medium"}
                        color={selected ? "primary.700" : "neutral.600"}
                        borderBottom="2px solid"
                        borderColor={selected ? "primary.600" : "transparent"}
                        cursor="pointer"
                        transition="color 0.15s, border-color 0.15s"
                        _hover={{ color: "primary.700" }}
                        _focusVisible={{ outline: "2px solid", outlineColor: "primary.300", outlineOffset: "2px" }}
                        onClick={() => onChange(tab.status)}
                    >
                        {tab.label}
                        {tab.count !== undefined && (
                            <Box
                                as="span"
                                px={2}
                                py={0.5}
                                borderRadius="full"
                                fontSize="xs"
                                bg={selected ? "primary.100" : "neutral.100"}
                                color={selected ? "primary.700" : "neutral.600"}
                            >
                                {tab.count}
                            </Box>
                        )}
                    </chakra.button>
                )
            })}
        </HStack>
    )
}

export default MarketStatusTabs
