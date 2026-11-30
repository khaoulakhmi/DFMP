import { Box, chakra, Flex, HStack, Text } from "@chakra-ui/react"
import { FiCheck, FiChevronLeft, FiEdit2, FiX } from "react-icons/fi"
import { useNavigate } from "react-router-dom"
import Button from "@/shared/components/atoms/button"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Market } from "@/shared/types/market.types"
import type { MarketAction } from "@/shared/hooks/useMarketActions"
import { formatMarketDate, isMarketPending } from "../../market.utils"
import MarketStatusBadge from "../MarketStatusBadge"
import MarketLifecycleBadge from "./MarketLifecycleBadge"

type Props = {
    market: Market
    canManage: boolean
    isWorking: boolean
    onAction: (action: MarketAction) => void
}

const MarketDetailHeader = ({ market, canManage, isWorking, onAction }: Props) => {
    const { t } = useI18n()
    const navigate = useNavigate()
    const pending = isMarketPending(market)

    return (
        <Flex
            justify="space-between"
            align={{ base: "stretch", lg: "flex-start" }}
            direction={{ base: "column", lg: "row" }}
            gap={4}
        >
            <HStack align="flex-start" gap={4} minW={0}>
                <chakra.button
                    type="button"
                    aria-label={t("markets.detail.back")}
                    title={t("markets.detail.back")}
                    display="inline-flex" alignItems="center" justifyContent="center"
                    w="11" h="11" flexShrink={0}
                    bg="white" color="neutral.700" fontSize="lg"
                    border="1px solid" borderColor="neutral.200" borderRadius="lg"
                    cursor="pointer"
                    _hover={{ bg: "neutral.50" }}
                    _focusVisible={{ outline: "2px solid", outlineColor: "primary.300" }}
                    onClick={() => navigate("/markets")}
                >
                    <FiChevronLeft />
                </chakra.button>

                <Box minW={0}>
                    <Flex align="center" gap={3} wrap="wrap">
                        <Text as="h1" fontSize={{ base: "xl", md: "3xl" }} fontWeight="bold" color="neutral.900">
                            {t("markets.detail.title", { number: market.marketNumber })}
                        </Text>
                        <MarketStatusBadge status={market.status} size="md" />
                        {/* Contract lifecycle, distinct from the approval status above. */}
                        <MarketLifecycleBadge lifecycle={market.lifecycle} size="md" />
                    </Flex>
                    <Text mt={1} color="neutral.500" fontSize={{ base: "sm", md: "md" }}>
                        {[
                            market.lot.name,
                            market.provider.company,
                            t("markets.detail.signedOn", { date: formatMarketDate(market.date) }),
                        ].join(" · ")}
                    </Text>
                </Box>
            </HStack>

            {canManage && (
                <HStack gap={3} flexShrink={0} flexWrap="wrap">
                    <Box w={{ base: "full", sm: "32" }}>
                        <Button
                            type="button"
                            variant="secondary"
                            disabled={!pending}
                            {...(!pending && { title: t("markets.errors.MARKET_NOT_EDITABLE") })}
                            onClick={() => navigate(`/markets/${market.id}/edit`)}
                        >
                            <HStack justify="center" gap={2}><FiEdit2 /><Text>{t("markets.actions.edit")}</Text></HStack>
                        </Button>
                    </Box>

                    {pending ? (
                        <>
                            <Box w={{ base: "full", sm: "32" }}>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    bg="error.50"
                                    color="error.600"
                                    _hover={{ bg: "error.100" }}
                                    disabled={isWorking}
                                    onClick={() => onAction("reject")}
                                >
                                    <HStack justify="center" gap={2}><FiX /><Text>{t("markets.actions.reject")}</Text></HStack>
                                </Button>
                            </Box>
                            <Box w={{ base: "full", sm: "36" }}>
                                <Button type="button" disabled={isWorking} onClick={() => onAction("approve")}>
                                    <HStack justify="center" gap={2}><FiCheck /><Text>{t("markets.actions.approve")}</Text></HStack>
                                </Button>
                            </Box>
                        </>
                    ) : (
                        <Box w={{ base: "full", sm: "40" }}>
                            {/* Decided markets cannot change status again. */}
                            <Button type="button" variant="secondary" disabled>
                                {t(market.status === "APPROVED" ? "markets.detail.alreadyApproved" : "markets.detail.alreadyRejected")}
                            </Button>
                        </Box>
                    )}
                </HStack>
            )}
        </Flex>
    )
}

export default MarketDetailHeader
