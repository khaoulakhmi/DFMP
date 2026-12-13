import type { ReactNode } from "react"
import { Box, Flex, SimpleGrid, Spinner, Text, VStack } from "@chakra-ui/react"
import { useNavigate, useParams } from "react-router-dom"
import Button from "@/shared/components/atoms/button"
import BreadcrumbNavigation from "@/shared/components/molecules/breadcrumbNavigation"
import { useI18n } from "@/shared/i18n/useI18n"
import { isNotFoundError } from "@/shared/utils/apiError"
import { useMarketActions } from "@/shared/hooks/useMarketActions"
import { useCanManageMarkets, useMarketDetail } from "@/shared/hooks/useMarketQueries"
import MarketContractCard from "./detail/MarketContractCard"
import MarketDetailHeader from "./detail/MarketDetailHeader"
import MarketRelationsCard from "./detail/MarketRelationsCard"
import MarketRenewalHistory from "./detail/MarketRenewalHistory"
import MarketInvoicesCard from "./detail/MarketInvoicesCard"
import MarketLotCard from "./detail/MarketLotCard"
import MarketSupplierCard from "./detail/MarketSupplierCard"
import MarketVisasTimeline from "./detail/MarketVisasTimeline"
import MarketPricesCard from "./detail/MarketPricesCard"

// Route ids are positive integers; anything else cannot exist.
const parseMarketId = (value: string | undefined) => {
    const id = Number(value)
    return Number.isInteger(id) && id > 0 ? id : undefined
}

type StateMessageProps = {
    title: string
    description: string
    action: ReactNode
    tone?: "neutral" | "error"
}

const StateMessage = ({ title, description, action, tone = "neutral" }: StateMessageProps) => (
    <Flex
        direction="column" align="center" textAlign="center" gap={3}
        py={16} px={6}
        bg={tone === "error" ? "error.50" : "white"}
        border="1px solid" borderColor={tone === "error" ? "error.200" : "neutral.200"}
        borderRadius="xl"
    >
        <Text fontSize="lg" fontWeight="semibold" color={tone === "error" ? "error.700" : "neutral.900"}>{title}</Text>
        <Text fontSize="sm" color="neutral.600" maxW="md">{description}</Text>
        <Box w="48" mt={2}>{action}</Box>
    </Flex>
)

const MarketDetailPage = () => {
    const { t } = useI18n()
    const navigate = useNavigate()
    const { id } = useParams<{ id: string }>()
    const marketId = parseMarketId(id)
    const canManage = useCanManageMarkets()
    const marketQuery = useMarketDetail(marketId)
    const actions = useMarketActions()
    const market = marketQuery.data

    const backToList = (
        <Button type="button" variant="secondary" onClick={() => navigate("/markets")}>
            {t("markets.detail.backToList")}
        </Button>
    )

    const renderBody = () => {
        if (marketId === undefined || (marketQuery.isError && isNotFoundError(marketQuery.error))) {
            return (
                <StateMessage
                    title={t("markets.detail.notFoundTitle")}
                    description={t("markets.detail.notFoundBody")}
                    action={backToList}
                />
            )
        }

        if (marketQuery.isLoading) {
            return (
                <Flex justify="center" align="center" direction="column" gap={3} py={24}>
                    <Spinner color="primary.500" size="lg" />
                    <Text fontSize="sm" color="neutral.500">{t("common.loadingData")}</Text>
                </Flex>
            )
        }

        if (!market) {
            return (
                <StateMessage
                    tone="error"
                    title={t("markets.detail.loadErrorTitle")}
                    description={t("common.failedToLoad")}
                    action={(
                        <Button type="button" variant="secondary" onClick={() => void marketQuery.refetch()}>
                            {t("common.retry")}
                        </Button>
                    )}
                />
            )
        }

        return (
            <VStack align="stretch" gap={6}>
                <MarketDetailHeader
                    market={market}
                    canManage={canManage}
                    isWorking={actions.isWorking}
                    onAction={action => actions.request(action, market)}
                />

                <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap={4} alignItems="stretch">
                    <MarketSupplierCard provider={market.provider} />
                    <MarketLotCard lot={market.lot} />
                    <MarketVisasTimeline market={market} />
                </SimpleGrid>

                <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} alignItems="stretch">
                    <MarketContractCard market={market} canManage={canManage} />
                    <MarketInvoicesCard count={market._count.invoices} />
                </SimpleGrid>
                                <MarketPricesCard
                    key={market.updatedAt + (market.items ?? []).map(item => `${item.lotItemId}:${item.unitPrice}`).join(",")}
                    market={market}
                    canManage={canManage}
                />

                <MarketRelationsCard market={market} />

                {market.renewals && market.renewals.length > 0 && (
                    <MarketRenewalHistory renewals={market.renewals} />
                )}
            </VStack>
        )
    }

    return (
        <Box>
            <BreadcrumbNavigation
                items={[
                    { label: t("dashboard"), href: "/" },
                    { label: t("markets.title"), href: "/markets" },
                    { label: market?.marketNumber ?? t("markets.detail.breadcrumb"), isCurrentPage: true },
                ]}
            />
            {renderBody()}
            {actions.dialog}
        </Box>
    )
}

export default MarketDetailPage
