import type { Lot } from "@/shared/types/lot.types"
import type { TVA } from "@/shared/types/product.types"

export type SpecificationDetails = NonNullable<Lot["specifications"]> & {
    tendering?: NonNullable<Lot["specifications"]>["tendering"]
}

export const tvaLabels: Record<TVA, string> = {
    ZERO: "TVA 0%",
    NINE: "TVA 9%",
    NINETEEN: "TVA 19%",
}

export const tvaRate = (tva: TVA) =>
    tva === "NINETEEN" ? 0.19 : tva === "NINE" ? 0.09 : 0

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

export const formatShortDate = (value?: string | null) => {
    if (!value) return "-"
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    return new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "short",
    }).format(date)
}

export const formatMoney = (value?: number | null) => {
    if (value === null || value === undefined || Number.isNaN(value)) return "-"
    return `${new Intl.NumberFormat("fr-FR", {
        maximumFractionDigits: 0,
    }).format(value)} DA`
}


// What the user types in the quantity/estimate fields (inputs always give strings).
export type LotItemDraft = {
    quantityMin: string
    quantityMax: string
    evaluationPrice: string
}

export const emptyLotItemDraft: LotItemDraft = { quantityMin: "", quantityMax: "", evaluationPrice: "" }

const isWholeNumber = (value: string) => /^\d+$/.test(value.trim())

// Same rules as the backend; returns the problem to show, or null if valid.
export const lotItemDraftError = (draft: LotItemDraft): string | null => {
    if (!isWholeNumber(draft.quantityMin) || !isWholeNumber(draft.quantityMax)) {
        return "Les quantités doivent être des nombres entiers positifs."
    }
    if (Number(draft.quantityMin) > Number(draft.quantityMax)) {
        return "La quantité min ne peut pas dépasser la quantité max."
    }
    const price = draft.evaluationPrice.trim()
    if (price !== "" && (Number.isNaN(Number(price)) || Number(price) < 0)) {
        return "L'estimation doit être un montant positif."
    }
    return null
}

export const lotItemDraftToPayload = (draft: LotItemDraft) => ({
    quantityMin: Number(draft.quantityMin),
    quantityMax: Number(draft.quantityMax),
    evaluationPrice: draft.evaluationPrice.trim() === "" ? null : Number(draft.evaluationPrice),
})