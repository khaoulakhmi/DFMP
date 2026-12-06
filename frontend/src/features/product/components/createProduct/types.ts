import { TVA } from "@/shared/types/product.types"

export type ProductForm = {
    name: string
    unit: string
    tva: TVA
    designationId: string
}