import type { SpecificationStatus } from "@/shared/types/specification.types"
import type { BadgeVariant } from "@/shared/components/atoms/badge"

export const statusLabels: Record<SpecificationStatus, string> = {
    DRAFT: "Brouillon",
    PUBLISHED: "Publié",
    VALIDATED: "Validé",
    ATTRIBUTED: "Attribué",
}

export const statusVariants: Record<SpecificationStatus, BadgeVariant> = {
    DRAFT: "neutral",
    PUBLISHED: "primary",
    VALIDATED: "warning",
    ATTRIBUTED: "success",
}

// Same rule as the backend: validated or attributed cahiers can't be edited.
export const isLocked = (status: SpecificationStatus) => status === "VALIDATED" || status === "ATTRIBUTED"
export const formatDate = (value?: string | null) => {
    if (!value) return "Non renseignee"
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    return new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date)
}

export const formatMoney = (value?: number | null) => {
    if (value === null || value === undefined || Number.isNaN(value)) return "-"
    return `${new Intl.NumberFormat("fr-FR", {
        maximumFractionDigits: 0,
    }).format(value)} DA`
}

export const optionalString = (value?: string | null) => {
    const trimmed = value?.trim()
    return trimmed ? trimmed : null
}

export const optionalDate = (value?: string | null) => value || null
