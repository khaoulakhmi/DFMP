import {
    keepPreviousData,
    useMutation,
    useQueries,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query"
import { lotApi } from "@/api/lot.api"
import { marketApi, type MarketListParams } from "@/api/market.api"
import { providerApi } from "@/api/provider.api"
import { useAuth } from "@/shared/context/useAuth"
import type {
    ContractPeriodDTO,
    CreateMarketDTO,
    Market,
    MarketStatus,
    RenewMarketDTO,
    ReplaceMarketDTO,
} from "@/shared/types/market.types"
import type { Role } from "@/shared/types/user.type"
import {
    MARKET_MANAGER_ROLES,
    MARKET_STATUSES,
} from "@/features/market/market.utils"

export const marketKeys = {
    all: ["markets"] as const,
    list: (params: MarketListParams) => ["markets", "list", params] as const,
    stats: (status: MarketStatus | "ALL") =>
        ["markets", "stats", status] as const,
    detail: (id: number) => ["markets", "detail", id] as const,
}

export const useMarketList = (params: MarketListParams) =>
    useQuery({
        queryKey: marketKeys.list(params),
        queryFn: () => marketApi.list(params),
        placeholderData: keepPreviousData,
    })

export type MarketCounts = Record<MarketStatus | "ALL", number | undefined>

const statsScopes = ["ALL", ...MARKET_STATUSES] as const

/**
 * Totals per status. There is no stats endpoint, so each count is read from
 * `pagination.total` of a one-row list request.
 */
export const useMarketStats = () =>
    useQueries({
        queries: statsScopes.map((scope) => ({
            queryKey: marketKeys.stats(scope),
            queryFn: () =>
                marketApi.list({
                    page: 1,
                    pageSize: 1,
                    ...(scope === "ALL" ? {} : { status: scope }),
                }),
            select: (response: Awaited<ReturnType<typeof marketApi.list>>) =>
                response.pagination.total,
        })),
        combine: (results) => ({
            counts: Object.fromEntries(
                statsScopes.map((scope, index) => [
                    scope,
                    results[index]?.data,
                ]),
            ) as MarketCounts,
            isLoading: results.some((result) => result.isLoading),
            isError: results.some((result) => result.isError),
            refetch: () =>
                Promise.all(results.map((result) => result.refetch())),
        }),
    })

export const useMarketDetail = (id: number | undefined) =>
    useQuery({
        queryKey: marketKeys.detail(id ?? 0),
        queryFn: () => marketApi.getById(id ?? 0),
        enabled: id !== undefined,
    })

// Full supplier record (NIF, RC, bank...). Same key as the provider pages.
export const useMarketProvider = (providerId: string | undefined) =>
    useQuery({
        queryKey: ["providers", providerId ?? ""],
        queryFn: () => providerApi.getById(providerId ?? ""),
        enabled: Boolean(providerId),
    })

// Full lot record with designation, products and specification. Same key as the lot pages.
export const useMarketLot = (lotId: number | undefined) =>
    useQuery({
        queryKey: ["lots", String(lotId ?? "")],
        queryFn: () => lotApi.getById(lotId ?? 0),
        enabled: lotId !== undefined,
    })

/**
 * How many lots can receive a market (lots linked to a Cahier de Charge).
 * Uses the lot list's `hasSpecification` filter and reads `pagination.total`.
 */
export const useEligibleLotCount = () =>
    useQuery({
        queryKey: ["lots", "eligible-for-market"],
        queryFn: () =>
            lotApi.list({ page: 1, pageSize: 1, readyForMarket: true }),
        select: (response) => response.pagination.total,
    })

export const useCreateMarket = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: CreateMarketDTO) => marketApi.create(payload),
        onSuccess: (market) => {
            queryClient.setQueryData(marketKeys.detail(market.id), market)
            return queryClient.invalidateQueries({ queryKey: marketKeys.all })
        },
    })
}

// Renewal, replacement and contract period all change the same market views.
const useMarketMutation = <TVariables>(
    mutationFn: (variables: TVariables) => Promise<Market>,
) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn,
        onSuccess: (market) => {
            queryClient.setQueryData(marketKeys.detail(market.id), market)
            return queryClient.invalidateQueries({ queryKey: marketKeys.all })
        },
    })
}

export const useRenewMarket = () =>
    useMarketMutation(
        ({ id, payload }: { id: number; payload: RenewMarketDTO }) =>
            marketApi.renew(id, payload),
    )

// Returns the new market; the replaced one is refreshed by the invalidation.
export const useReplaceMarket = () =>
    useMarketMutation(
        ({ id, payload }: { id: number; payload: ReplaceMarketDTO }) =>
            marketApi.replace(id, payload),
    )

export const useSetContractPeriod = () =>
    useMarketMutation(
        ({ id, payload }: { id: number; payload: ContractPeriodDTO }) =>
            marketApi.setContractPeriod(id, payload),
    )

export const useHasRole = (roles: readonly Role[]) => {
    const { user } = useAuth()
    return Boolean(user && roles.includes(user.role))
}

export const useCanManageMarkets = () => useHasRole(MARKET_MANAGER_ROLES)

export const useUpdateMarketStatus = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            id,
            status,
        }: {
            id: number
            status: Exclude<MarketStatus, "PENDING">
        }) => marketApi.updateStatus(id, { status }),
        onSuccess: (market) => {
            queryClient.setQueryData(marketKeys.detail(market.id), market)
        },
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: marketKeys.all }),
    })
}

export const useDeleteMarket = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: number) => marketApi.delete(id),
        onSuccess: (_data, id) => {
            queryClient.removeQueries({ queryKey: marketKeys.detail(id) })
        },
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: marketKeys.all }),
    })
}
