import type { ReactNode } from "react"
import { Link, Text, VStack } from "@chakra-ui/react"
import { Link as RouterLink } from "react-router-dom"
import type { MarketSortField } from "@/api/market.api"
import Table from "@/shared/components/organisms/Table"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Market } from "@/shared/types/market.types"
import type { PaginatedResponse } from "@/shared/types/pagination.types"
import type { Column, ServerTableState } from "@/shared/types/table.types"
import type { MarketAction } from "@/shared/hooks/useMarketActions"
import { formatMarketDate } from "../market.utils"
import MarketRowActions from "./MarketRowActions"
import MarketStatusBadge from "./MarketStatusBadge"
import MarketLifecycleBadge from "./detail/MarketLifecycleBadge"

type Translate = ReturnType<typeof useI18n>["t"]

type Props = {
    response: PaginatedResponse<Market> | undefined
    isLoading: boolean
    isError: boolean
    onRetry: () => void
    server: ServerTableState
    filters: ReactNode
    canManage: boolean
    onAction: (action: MarketAction, market: Market) => void
}

const Muted = ({ children }: { children: ReactNode }) => (
    <Text fontSize="xs" color="neutral.500">{children}</Text>
)

const Awaiting = ({ label }: { label: string }) => (
    <Text fontSize="sm" fontWeight="medium" color="warning.700">{label}</Text>
)

// A visa still due on a pending market reads "En attente"; otherwise "—".
const VisaCell = ({ number, date, awaiting, t }: {
    number: string | null
    date: string | null
    awaiting: boolean
    t: Translate
}) => {
    if (number) {
        return (
            <VStack align="start" gap={0}>
                <Text fontSize="sm" color="neutral.900">{number}</Text>
                <Muted>{formatMarketDate(date)}</Muted>
            </VStack>
        )
    }

    return awaiting ? <Awaiting label={t("markets.visa.awaiting")} /> : <Text color="neutral.400">—</Text>
}

const sortable = (field: MarketSortField) => ({ sortable: true, sortField: field })

const createColumns = (
    t: Translate,
    canManage: boolean,
    onAction: Props["onAction"],
): Column<Market>[] => [
    {
        key: "marketNumber",
        label: t("markets.columns.number"),
        ...sortable("marketNumber"),
        render: (_value, market) => (
            <Link asChild color="primary.700" fontWeight="semibold" _hover={{ color: "primary.800" }}>
                <RouterLink to={`/markets/${market.id}`}>{market.marketNumber}</RouterLink>
            </Link>
        ),
    },
    {
        key: "lot",
        label: t("markets.columns.lot"),
        render: (_value, market) => (
            <Text fontSize="sm" fontWeight="medium" color="neutral.900" maxW="56" truncate title={market.lot.name}>
                {market.lot.name}
            </Text>
        ),
    },
    {
        key: "provider",
        label: t("markets.columns.provider"),
        render: (_value, market) => (
            <VStack align="start" gap={0}>
                <Text fontSize="sm" color="neutral.900" maxW="48" truncate title={market.provider.company}>
                    {market.provider.company}
                </Text>
                <Muted>{market.provider.name}</Muted>
            </VStack>
        ),
    },
    {
        key: "date",
        label: t("markets.columns.date"),
        ...sortable("date"),
        render: (_value, market) => formatMarketDate(market.date),
    },
    {
        key: "visaNumberCM",
        label: t("markets.columns.visaCM"),
        render: (_value, market) => (
            <VisaCell
                number={market.visaNumberCM}
                date={market.visaDateCM}
                awaiting={market.status === "PENDING"}
                t={t}
            />
        ),
    },
    {
        key: "visaNumberCF",
        label: t("markets.columns.visaCF"),
        render: (_value, market) => (
            <VisaCell
                number={market.visaNumberCF}
                date={market.visaDateCF}
                // C.F. is only due once C.M. has been granted.
                awaiting={market.status === "PENDING" && Boolean(market.visaNumberCM)}
                t={t}
            />
        ),
    },
    {
        key: "_count",
        label: t("markets.columns.invoices"),
        render: (_value, market) => <Text textAlign="end">{market._count.invoices}</Text>,
    },
    {
        key: "status",
        label: t("markets.columns.status"),
        ...sortable("status"),
        render: (_value, market) => (
            <VStack align="start" gap={1}>
                <MarketStatusBadge status={market.status} />
                {/* Lifecycle adds information only once a deal is approved or replaced. */}
                {(market.status === "APPROVED" || market.lifecycle.status === "REPLACED") && (
                    <MarketLifecycleBadge lifecycle={market.lifecycle} />
                )}
            </VStack>
        ),
    },
    {
        key: "actions",
        label: "",
        width: "56px",
        render: (_value, market) => (
            <MarketRowActions market={market} canManage={canManage} onAction={onAction} />
        ),
    },
]

const MarketTable = ({ response, isLoading, isError, onRetry, server, filters, canManage, onAction }: Props) => {
    const { t } = useI18n()

    return (
        <Table
            data={response?.data ?? []}
            columns={createColumns(t, canManage, onAction)}
            searchable
            searchPlaceholder={t("markets.searchPlaceholder")}
            filters={filters}
            isLoading={isLoading}
            isError={isError}
            onRetry={onRetry}
            server={server}
            keyExtractor={market => String(market.id)}
        />
    )
}

export default MarketTable
