import type { Designation } from "./designation.types"

export const TVA = {
    ZERO: "ZERO",
    NINE: "NINE",
    NINETEEN: "NINETEEN",
} as const

export type TVA = typeof TVA[keyof typeof TVA]

export type ProductLotLink = {
    id: number
    lotId: number
    quantityMin: number
    quantityMax: number
    evaluationPrice: string | null
    lot: { id: number; name: string }
}

export type Product = {
    id: number
    name: string
    unit: string
    tva: TVA
    designationId: number
    createdAt: string
    updatedAt: string
    designation?: Designation
    lotItems?: ProductLotLink[]
}

export type CreateProductDTO = {
    name: string
    unit: string
    tva: TVA
    designationId: number
}

export type UpdateProductDTO = Partial<CreateProductDTO>