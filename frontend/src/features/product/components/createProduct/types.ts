import { TVA } from "@/shared/types/product.types"

export type ProductForm = {
    name: string
    unit: string
    tva: TVA
    designationId: string
}

export const UNIT_OPTIONS = [
    "Kg", "Litre", "Piece", "Boite", "Carton", "Sac", "Tonne", "m2", "m3", "Unite",
]