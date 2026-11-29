import { useMutation } from "@tanstack/react-query"
import { marketApi, type MarketListParams } from "@/api/market.api"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Market } from "@/shared/types/market.types"
import { MAX_PAGE_SIZE } from "@/shared/types/pagination.types"
import { downloadCsv, toCsv, type CsvColumn } from "@/shared/utils/csv"
import { formatMarketDate, lifecycleConfig, marketStatusConfig } from "@/features/market/market.utils"

// Fetches every page that matches the search, filters and sort, one request
// at a time. Any `page` / `pageSize` in `params` is ignored.
const fetchAllMarkets = async (params: MarketListParams) => {
    const markets: Market[] = []
    let page = 1
    let totalPages = 1

    do {
        const response = await marketApi.list({ ...params, page, pageSize: MAX_PAGE_SIZE })
        markets.push(...response.data)
        totalPages = response.pagination.totalPages
        page += 1
    } while (page <= totalPages)

    return markets
}

export const useMarketExport = () => {
    const { t } = useI18n()

    const columns: CsvColumn<Market>[] = [
        { label: t("markets.columns.number"), value: market => market.marketNumber },
        { label: t("markets.columns.lot"), value: market => market.lot.name },
        { label: t("markets.columns.provider"), value: market => market.provider.company },
        { label: t("markets.csv.representative"), value: market => market.provider.name },
        { label: t("markets.columns.date"), value: market => formatMarketDate(market.date, "") },
        { label: t("markets.csv.depositDate"), value: market => formatMarketDate(market.depositDate, "") },
        { label: t("markets.csv.visaNumberCM"), value: market => market.visaNumberCM },
        { label: t("markets.csv.visaDateCM"), value: market => formatMarketDate(market.visaDateCM, "") },
        { label: t("markets.csv.visaNumberCF"), value: market => market.visaNumberCF },
        { label: t("markets.csv.visaDateCF"), value: market => formatMarketDate(market.visaDateCF, "") },
        { label: t("markets.form.startDate"), value: market => formatMarketDate(market.startDate, "") },
        { label: t("markets.form.endDate"), value: market => formatMarketDate(market.endDate, "") },
        { label: t("markets.columns.invoices"), value: market => market._count.invoices },
        { label: t("markets.columns.status"), value: market => t(marketStatusConfig[market.status].label) },
        { label: t("markets.contract.lifecycle"), value: market => t(lifecycleConfig[market.lifecycle.status].label) },
        { label: t("markets.csv.renewals"), value: market => market.lifecycle.renewalCount },
    ]

    return useMutation({
        mutationFn: async (params: MarketListParams) => {
            const markets = await fetchAllMarkets(params)

            if (markets.length > 0) {
                downloadCsv(`marches-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(markets, columns))
            }

            return markets.length
        },
    })
}
