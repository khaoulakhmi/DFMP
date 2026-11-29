import { Box, Flex, HStack, Text, VStack } from "@chakra-ui/react"
import { FiDownload, FiPlus } from "react-icons/fi"
import { useNavigate } from "react-router-dom"
import type { MarketSortField } from "@/api/market.api"
import Button from "@/shared/components/atoms/button"
import BreadcrumbNavigation from "@/shared/components/molecules/breadcrumbNavigation"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import { useServerTable } from "@/shared/hooks/useServerTable"
import { useI18n } from "@/shared/i18n/useI18n"
import type { MarketStatus } from "@/shared/types/market.types"
import { useMarketActions } from "@/shared/hooks/useMarketActions"
import { useMarketExport } from "@/shared/hooks/useMarketExport"
import { useCanManageMarkets, useMarketList, useMarketStats } from "@/shared/hooks/useMarketQueries"
import MarketFilters from "./MarketFilters"
import MarketStats from "./MarketStats"
import MarketStatusTabs from "./MarketStatusTabs"
import MarketTable from "./MarketTable"

type MarketListFilters = {
    status?: MarketStatus | undefined
    providerId?: string | undefined
    lotId?: number | undefined
}

const MarketListPage = () => {
    const { t } = useI18n()
    const navigate = useNavigate()
    const canManage = useCanManageMarkets()

    const table = useServerTable<MarketSortField, MarketListFilters>({ pageSize: 10 })
    const marketsQuery = useMarketList(table.params)
    const stats = useMarketStats()
    const actions = useMarketActions()
    const exportMutation = useMarketExport()

    const handleExport = () => {
        // Every page that matches the current search, filters and sort.
        exportMutation.mutate(table.params, {
            onSuccess: count => toaster.create(count > 0
                ? { title: t("markets.export.success", { count }), type: "success" }
                : { title: t("markets.export.empty"), type: "info" }),
            onError: () => toaster.create({ title: t("markets.export.error"), type: "error" }),
        })
    }

    return (
        <Box>
            <BreadcrumbNavigation
                items={[
                    { label: t("dashboard"), href: "/" },
                    { label: t("markets.title"), isCurrentPage: true },
                ]}
            />

            <VStack align="stretch" gap={6}>
                <Flex
                    justify="space-between"
                    align={{ base: "stretch", md: "flex-start" }}
                    direction={{ base: "column", md: "row" }}
                    gap={4}
                >
                    <Box>
                        <Text as="h1" fontSize={{ base: "2xl", md: "3xl" }} fontWeight="bold" color="neutral.900">
                            {t("markets.title")}
                        </Text>
                        <Text mt={1} color="neutral.500">{t("markets.description")}</Text>
                    </Box>

                    <HStack gap={3} flexShrink={0}>
                        <Box w={{ base: "full", md: "36" }}>
                            <Button
                                type="button"
                                variant="secondary"
                                disabled={exportMutation.isPending}
                                onClick={handleExport}
                            >
                                <HStack justify="center" gap={2}>
                                    <FiDownload />
                                    <Text>{exportMutation.isPending ? t("markets.export.running") : t("markets.export.label")}</Text>
                                </HStack>
                            </Button>
                        </Box>
                        {canManage && (
                            <Box w={{ base: "full", md: "48" }}>
                                <Button type="button" onClick={() => navigate("/markets/create")}>
                                    <HStack justify="center" gap={2}><FiPlus /><Text>{t("markets.new")}</Text></HStack>
                                </Button>
                            </Box>
                        )}
                    </HStack>
                </Flex>

                <MarketStats
                    counts={stats.counts}
                    isLoading={stats.isLoading}
                    isError={stats.isError}
                    onRetry={() => void stats.refetch()}
                />

                <VStack align="stretch" gap={4}>
                    <MarketStatusTabs
                        value={table.filters.status}
                        counts={stats.counts}
                        onChange={status => table.setFilter("status", status)}
                    />

                    <MarketTable
                        response={marketsQuery.data}
                        isLoading={marketsQuery.isLoading}
                        isError={marketsQuery.isError}
                        onRetry={() => void marketsQuery.refetch()}
                        server={table.tableState(marketsQuery.data?.pagination, marketsQuery.isFetching)}
                        canManage={canManage}
                        onAction={actions.request}
                        filters={(
                            <MarketFilters
                                providerId={table.filters.providerId}
                                lotId={table.filters.lotId}
                                onProviderChange={providerId => table.setFilter("providerId", providerId)}
                                onLotChange={lotId => table.setFilter("lotId", lotId)}
                            />
                        )}
                    />
                </VStack>

                {actions.dialog}
            </VStack>
        </Box>
    )
}

export default MarketListPage
