import { productApi } from "@/api/product.api"
import Button from "@/shared/components/atoms/button"
import TextField from "@/shared/components/molecules/Forms/textField"
import SelectField from "@/shared/components/molecules/Forms/selectField"
import DesignationSelect from "@/shared/components/molecules/Forms/DesignationSelect"
import LotSelect from "@/shared/components/molecules/Forms/LotSelect"
import Modal from "@/shared/components/molecules/modal"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import { TVA } from "@/shared/types/product.types"
import { Box, HStack, SimpleGrid, VStack } from "@chakra-ui/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { Controller, useForm, useWatch} from "react-hook-form"
import { lotApi } from "@/api/lot.api"

const required = (label: string) => `${label} is required`

type ProductForm = {
    name: string
    unit: string
    tva: TVA
    designationId: string
    lotId: string
    quantityMin: number
    quantityMax: number
    evaluationPrice: string 
}

const emptyForm = (designationId?: number | null, lotId?: number | null): ProductForm => ({
    name: "",
    unit: "Kg",
    tva: TVA.NINETEEN,
    designationId: designationId ? String(designationId) : "",
    lotId: lotId ? String(lotId) : "",
    quantityMin: 0,
    quantityMax: 0,
    evaluationPrice: "",
})

interface CreateProductModalProps {
    open: boolean
    onClose: () => void
    defaultDesignationId?: number | null
    defaultLotId?: number | null
}

const CreateProductModal = ({
    open,
    onClose,
    defaultDesignationId,
    defaultLotId,
}: CreateProductModalProps) => {
    const queryClient = useQueryClient()
    const { register, handleSubmit, reset, control, setValue, getValues, formState: { errors, isDirty } } = useForm<ProductForm>({
        mode: "onBlur",
        defaultValues: emptyForm(defaultDesignationId, defaultLotId),
    })

        const designationId = useWatch({ control, name: "designationId" })

    useEffect(() => {
        if (open) reset(emptyForm(defaultDesignationId, defaultLotId))
    }, [defaultDesignationId, defaultLotId, open, reset])


       const createMutation = useMutation({
        mutationFn: async (data: ProductForm) => {
            const product = await productApi.create({
                name: data.name.trim(),
                unit: data.unit.trim(),
                tva: data.tva,
                designationId: Number(data.designationId),
            })
            try {
                await lotApi.addItem(Number(data.lotId), {
                    productId: product.id,
                    quantityMin: Number(data.quantityMin),
                    quantityMax: Number(data.quantityMax),
                    evaluationPrice: data.evaluationPrice.trim() === "" ? null : Number(data.evaluationPrice),
                })
                return { product, addedToLot: true }
            } catch {
                // The product exists now, even if adding it to the lot failed.
                return { product, addedToLot: false }
            }
        },
        onSuccess: ({ product, addedToLot }) => {
            queryClient.invalidateQueries({ queryKey: ["products"] })
            queryClient.invalidateQueries({ queryKey: ["lots"] })
            queryClient.invalidateQueries({ queryKey: ["designations"] })
            toaster.create(addedToLot
                ? { title: "Product created", description: `${product.name} was added to the lot.`, type: "success" }
                : { title: "Product created, not added to the lot", description: `${product.name} exists, but adding it to the lot failed. Add it from the lot page.`, type: "warning" })
            onClose()
        },
        onError: () => {
            toaster.create({ title: "Error", description: "Failed to create product. Please try again.", type: "error" })
        },
    })

    const handleClose = () => {
        if (!isDirty || window.confirm("Discard this product draft?")) onClose()
    }

        const onSubmit = (data: ProductForm) => createMutation.mutate(data)

    return (
        <Modal
            open={open}
            onClose={handleClose}
            title="Add Product"
            description="Create a product inside the selected lot."
            size="lg"
            closeOnInteractOutside={!isDirty && !createMutation.isPending}
            closeOnEscape={!createMutation.isPending}
            footer={(
                <HStack gap={3} justify="flex-end" w="full" wrap="wrap">
                    <Box w={{ base: "full", sm: "32" }}>
                        <Button type="button" variant="secondary" disabled={createMutation.isPending} onClick={handleClose}>
                            Cancel
                        </Button>
                    </Box>
                    <Box w={{ base: "full", sm: "40" }}>
                        <Button type="submit" form="create-product-form" disabled={createMutation.isPending}>
                            {createMutation.isPending ? "Creating..." : "Create Product"}
                        </Button>
                    </Box>
                </HStack>
            )}
        >
            <Box as="form" id="create-product-form" onSubmit={handleSubmit(onSubmit)}>
                <VStack gap={5} align="stretch">
                    <TextField label="Product name" error={errors.name?.message} required showRequiredIndicator {...register("name", { required: required("Product name") })} />
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                        <TextField label="Unit" error={errors.unit?.message} required showRequiredIndicator {...register("unit", { required: required("Unit") })} />
                        <Controller
                            control={control}
                            name="designationId"
                            rules={{ required: required("Designation") }}
                            render={({ field }) => (
                                <DesignationSelect
                                    label="Designation"
                                    placeholder="Select designation"
                                    error={errors.designationId?.message}
                                    required
                                    showRequiredIndicator
                                    value={field.value}
                                    onChange={designation => {
                                        const next = designation ? String(designation.id) : ""
                                        // Lots belong to one designation, so a new
                                        // designation needs a new lot choice.
                                        if (next !== field.value) setValue("lotId", "", { shouldValidate: false })
                                        field.onChange(next)
                                    }}
                                    onBlur={field.onBlur}
                                />
                            )}
                        />
                    </SimpleGrid>
                    <Controller
                        control={control}
                        name="lotId"
                        rules={{ required: required("Lot") }}
                        render={({ field }) => (
                            <LotSelect
                                label="Lot"
                                placeholder={designationId ? "Select lot" : "Select a designation first"}
                                designationId={designationId ? Number(designationId) : null}
                                disabled={!designationId}
                                error={errors.lotId?.message}
                                required
                                showRequiredIndicator
                                value={field.value}
                                onChange={lot => field.onChange(lot ? String(lot.id) : "")}
                                onBlur={field.onBlur}
                            />
                        )}
                    />
                    <SelectField label="TVA" error={errors.tva?.message} required showRequiredIndicator {...register("tva", { required: required("TVA") })}>
                        <option value={TVA.ZERO}>0%</option>
                        <option value={TVA.NINE}>9%</option>
                        <option value={TVA.NINETEEN}>19%</option>
                    </SelectField>
                                        <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
                        <TextField label="Quantity min" type="number" error={errors.quantityMin?.message} required showRequiredIndicator
                            {...register("quantityMin", { required: required("Quantity min"), valueAsNumber: true, min: { value: 0, message: "Must be ≥ 0" } })} />
                        <TextField label="Quantity max" type="number" error={errors.quantityMax?.message} required showRequiredIndicator
                            {...register("quantityMax", {
                                required: required("Quantity max"),
                                valueAsNumber: true,
                                validate: max => max >= Number(getValues("quantityMin")) || "Max must be ≥ min",
                            })} />
                        <TextField label="Estimate HT (DA)" type="number" step="0.01" placeholder="Optional" {...register("evaluationPrice")} />
                    </SimpleGrid>
                </VStack>
            </Box>
        </Modal>
    )
}

export default CreateProductModal
