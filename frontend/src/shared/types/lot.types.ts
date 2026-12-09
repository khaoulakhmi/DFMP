import type { Designation, SpecificationSummary } from "./designation.types"
import type { Product } from "./product.types"

// A product inside a lot, with its quantities and the administration's estimate.
export type LotItem = {
    id: number
    lotId: number
    productId: number
    quantityMin: number
    quantityMax: number
    evaluationPrice: string | null   // Prisma sends decimals as strings
    createdAt: string
    updatedAt: string
    product: Product
}

export type Lot = {
    id: number
    name: string
    designationId: number
    specificationsId: number | null
    createdAt: string
    updatedAt: string
    designation?: Designation
    items?: LotItem[]
    specifications?: SpecificationSummary | null
    // Present on list responses, which omit the full list of items.
    _count?: { items: number }
}

export type CreateLotDTO = {
    name: string
    designationId: number
    specificationsId?: number | null
}

export type UpdateLotDTO = Partial<CreateLotDTO>

export type AddLotItemDTO = {
    productId: number
    quantityMin: number
    quantityMax: number
    evaluationPrice?: number | null
}

export type UpdateLotItemDTO = Partial<Omit<AddLotItemDTO, "productId">>