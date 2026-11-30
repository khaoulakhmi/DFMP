import type { BadgeVariant } from "@/shared/components/atoms/badge"
import type { TranslationKey } from "@/shared/i18n/translations"
import { getApiErrorCode } from "@/shared/utils/apiError"
import type { SpecificationSummary } from "@/shared/types/designation.types"
import type { Market, MarketLifecycleStatus, MarketStatus } from "@/shared/types/market.types"
import type { Role } from "@/shared/types/user.type"
import { ALL_ROLES, PROCUREMENT_MANAGER_ROLES } from "@/shared/hooks/usePermissions"
export const MARKET_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const satisfies readonly MarketStatus[]

// Roles the backend lets create, edit, approve, reject and delete markets.
export const MARKET_MANAGER_ROLES: readonly Role[] = PROCUREMENT_MANAGER_ROLES

export const marketStatusConfig: Record<MarketStatus, {
    label: TranslationKey
    group: TranslationKey
    variant: BadgeVariant
    color: string
}> = {
    PENDING: { label: "markets.status.PENDING", group: "markets.group.PENDING", variant: "warning", color: "warning.600" },
    APPROVED: { label: "markets.status.APPROVED", group: "markets.group.APPROVED", variant: "success", color: "success.600" },
    REJECTED: { label: "markets.status.REJECTED", group: "markets.group.REJECTED", variant: "error", color: "error.600" },
}

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    // Market dates are calendar dates stored at UTC midnight.
    timeZone: "UTC",
})

export const formatMarketDate = (value: string | null | undefined, empty = "—") => {
    if (!value) return empty
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? empty : dateFormatter.format(date)
}

const amountFormatter = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
})

// Decimal columns arrive as strings ("12000000.00"); accept numbers too.
export const formatAmount = (value: string | number | null | undefined) => {
    if (value === null || value === undefined || value === "") return "—"
    const amount = Number(value)
    return Number.isFinite(amount) ? `${amountFormatter.format(amount)} DA` : "—"
}

const specificationTypes = new Set(["AO", "AP", "AC", "BC", "MG"])

// "Appel d'offres · 2026"; unknown types are shown as stored.
export const specificationLabel = (
    t: (key: TranslationKey) => string,
    specification: Pick<SpecificationSummary, "type" | "year">,
) => {
    const type = specificationTypes.has(specification.type)
        ? t(`specification.type.${specification.type}` as TranslationKey)
        : specification.type
    return `${type} · ${specification.year}`
}

// Contract lifecycle (from the backend), shown next to — not instead of — the approval status.
export const lifecycleConfig: Record<MarketLifecycleStatus, { label: TranslationKey; variant: BadgeVariant }> = {
    PENDING_APPROVAL: { label: "markets.lifecycle.PENDING_APPROVAL", variant: "warning" },
    REJECTED: { label: "markets.lifecycle.REJECTED", variant: "error" },
    REPLACED: { label: "markets.lifecycle.REPLACED", variant: "neutral" },
    PERIOD_NOT_SET: { label: "markets.lifecycle.PERIOD_NOT_SET", variant: "neutral" },
    UPCOMING: { label: "markets.lifecycle.UPCOMING", variant: "secondary" },
    ACTIVE: { label: "markets.lifecycle.ACTIVE", variant: "success" },
    EXPIRING: { label: "markets.lifecycle.EXPIRING", variant: "warning" },
    EXPIRED: { label: "markets.lifecycle.EXPIRED", variant: "error" },
}

// "YYYY-MM-DD" part of an API date, for <input type="date"> and API payloads.
export const toIsoDay = (value: string | null | undefined) => (value ? value.slice(0, 10) : "")

const parseDay = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`)

// Preview only: the backend computes the stored end date the same way (day clamped to month end).
export const addMonthsToDay = (iso: string, months: number) => {
    const date = parseDay(iso)
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months + 1, 0)).getUTCDate()
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, Math.min(date.getUTCDate(), lastDay)))
        .toISOString()
        .slice(0, 10)
}

// "5 ans", "2 ans et 3 mois", "45 jours" between two calendar days.
export const formatDuration = (
    t: (key: TranslationKey, params?: Record<string, string | number>) => string,
    from: string | null | undefined,
    to: string | null | undefined,
) => {
    if (!from || !to) return "—"
    const start = parseDay(from)
    const end = parseDay(to)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return "—"

    let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth()
    if (addMonthsToDay(from, months) > to.slice(0, 10)) months -= 1
    const days = Math.round((end.getTime() - parseDay(addMonthsToDay(from, months)).getTime()) / 86_400_000)

    const parts = [
        Math.floor(months / 12) > 0 ? t("markets.duration.years", { count: Math.floor(months / 12) }) : null,
        months % 12 > 0 ? t("markets.duration.months", { count: months % 12 }) : null,
        days > 0 ? t("markets.duration.days", { count: days }) : null,
    ].filter((part): part is string => part !== null)

    return parts.join(` ${t("markets.duration.and")} `)
}

// Route `/specifications/:id` is limited to these roles in the router.
export const SPECIFICATION_VIEWER_ROLES: readonly Role[] = ALL_ROLES

// The backend only allows edit, delete, approve and reject while pending.
export const isMarketPending = (market: Pick<Market, "status">) => market.status === "PENDING"

export const canDeleteMarket = (market: Pick<Market, "status" | "_count">) =>
    isMarketPending(market) && market._count.invoices === 0

const knownErrorCodes = new Set([
    "MARKET_NOT_FOUND",
    "MARKET_ALREADY_EXISTS",
    "MARKET_NOT_EDITABLE",
    "MARKET_RELATION_LOCKED",
    "INVALID_MARKET_TRANSITION",
    "MARKET_NOT_DELETABLE",
    "MARKET_IN_USE",
    "MARKET_LOT_WITHOUT_SPECIFICATION",
    "INVALID_REFERENCE",
    "VALIDATION_FAILED",
    "CONCURRENT_MODIFICATION",
    "MARKET_NOT_RENEWABLE",
    "MARKET_NOT_REPLACEABLE",
    "MARKET_ALREADY_REPLACED",
    "MARKET_CONTRACT_PERIOD_MISSING",
    "MARKET_CONTRACT_PERIOD_ALREADY_SET",
    "MARKET_EXPIRED",
    "MARKET_CHANGED",
    "REPLACEMENT_SAME_PROVIDER",
    "INVALID_CONTRACT_PERIOD",
    "INVALID_RENEWAL_END_DATE",
])

// Translation key for a failed market request; falls back to `fallback`.
export const marketErrorKey = (error: unknown, fallback: TranslationKey): TranslationKey => {
    const code = getApiErrorCode(error)
    return code && knownErrorCodes.has(code) ? (`markets.errors.${code}` as TranslationKey) : fallback
}
