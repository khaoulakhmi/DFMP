import type { CreateMarketDTO, ReplaceMarketDTO } from "@/shared/types/market.types"

// Every field the backend accepts on create; dates are "YYYY-MM-DD" from <input type="date">.
export type MarketFormValues = {
    marketNumber: string
    providerId: string
    lotId: number | null
    date: string
    startDate: string
    endDate: string
    depositDate: string
    visaNumberCM: string
    visaDateCM: string
    visaNumberCF: string
    visaDateCF: string
}

export const MARKET_FORM_FIELDS = [
    "marketNumber",
    "providerId",
    "lotId",
    "date",
    "startDate",
    "endDate",
    "depositDate",
    "visaNumberCM",
    "visaDateCM",
    "visaNumberCF",
    "visaDateCF",
] as const satisfies readonly (keyof MarketFormValues)[]

export const emptyMarketForm = (lotId: number | null = null): MarketFormValues => ({
    marketNumber: "",
    providerId: "",
    lotId,
    date: "",
    startDate: "",
    endDate: "",
    depositDate: "",
    visaNumberCM: "",
    visaDateCM: "",
    visaNumberCF: "",
    visaDateCF: "",
})

// Empty optional fields are left out; the backend rejects blank strings.
const contractPayload = (values: MarketFormValues): ReplaceMarketDTO => {
    const optional = (value: string) => value.trim() || undefined
    const depositDate = optional(values.depositDate)
    const visaNumberCM = optional(values.visaNumberCM)
    const visaDateCM = optional(values.visaDateCM)
    const visaNumberCF = optional(values.visaNumberCF)
    const visaDateCF = optional(values.visaDateCF)

    return {
        marketNumber: values.marketNumber.trim(),
        providerId: values.providerId,
        date: values.date,
        startDate: values.startDate,
        endDate: values.endDate,
        ...(depositDate && { depositDate }),
        ...(visaNumberCM && { visaNumberCM }),
        ...(visaDateCM && { visaDateCM }),
        ...(visaNumberCF && { visaNumberCF }),
        ...(visaDateCF && { visaDateCF }),
    }
}

export const toCreateMarketPayload = (values: MarketFormValues, lotId: number): CreateMarketDTO => ({
    ...contractPayload(values),
    lotId,
})

// A replacement never sends a lot: the backend uses the replaced market's lot.
export const toReplaceMarketPayload = (values: MarketFormValues): ReplaceMarketDTO => contractPayload(values)
