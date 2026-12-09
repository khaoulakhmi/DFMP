import { productApi } from "@/api/product.api"
import Button from "@/shared/components/atoms/button"
import BreadcrumbNavigation from "@/shared/components/molecules/breadcrumbNavigation"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import type { Product, UpdateProductDTO } from "@/shared/types/product.types"
import { Box, Flex, HStack, SimpleGrid, Spinner, Text } from "@chakra-ui/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { FiBox } from "react-icons/fi"
import { useNavigate, useParams } from "react-router-dom"
import GeneralInfo from "./createProduct/steps/generalInformation"
import { UNIT_OPTIONS, type ProductForm } from "./createProduct/types"

const toFormValues = (product: Product): ProductForm => ({
    name: product.name,
    unit: product.unit,
    tva: product.tva,
    designationId: String(product.designationId),
})

// Only fields the API accepts; the strict schema rejects anything else.
const toPayload = (data: ProductForm): UpdateProductDTO => ({
    name: data.name.trim(),
    unit: data.unit.trim(),
    tva: data.tva,
    designationId: Number(data.designationId),
})

const EditProductPage = () => {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { register, handleSubmit, reset, control, formState: { errors } } = useForm<ProductForm>({ mode: "onBlur" })

    const { data: product, isLoading, isError } = useQuery<Product>({
        queryKey: ["products", id],
        queryFn: () => productApi.getById(String(id)),
        enabled: Boolean(id),
    })

    useEffect(() => {
        if (product) reset(toFormValues(product))
    }, [product, reset])

    const updateMutation = useMutation({
        mutationFn: (data: UpdateProductDTO) => productApi.update(String(id), data),
        onSuccess: (updated) => {
            queryClient.invalidateQueries({ queryKey: ["products"] })
            queryClient.invalidateQueries({ queryKey: ["lots"] })
            queryClient.invalidateQueries({ queryKey: ["designations"] })
            toaster.create({ title: "Product updated", description: `${updated.name} has been updated.`, type: "success" })
            navigate(`/products/${id}`)
        },
        onError: () => {
            toaster.create({ title: "Error", description: "Failed to update product. Please try again.", type: "error" })
        },
    })

    if (isLoading) return <Flex h="64" align="center" justify="center"><Spinner /></Flex>

    if (isError || !product) {
        return (
            <Box p={6} bg="error.50" border="1px solid" borderColor="error.200" borderRadius="xl">
                <Text color="error.600" fontWeight="medium">Product not found or failed to load.</Text>
            </Box>
        )
    }

    // An older product may use a unit that isn't in the list: keep it selectable,
    // otherwise the select would silently switch it to "Kg" on save.
    const unitOptions = UNIT_OPTIONS.includes(product.unit) ? UNIT_OPTIONS : [product.unit, ...UNIT_OPTIONS]

    return (
        <Box p={{ base: 4, md: 6 }}>
            <BreadcrumbNavigation mb={4} items={[{ label: "Dashboard", href: "/" }, { label: "Products", href: "/products" }, { label: "Edit Product", isCurrentPage: true }]} />
            <Box as="form" onSubmit={handleSubmit(data => updateMutation.mutate(toPayload(data)))} bg="white" border="1px solid" borderColor="neutral.200" borderRadius="xl" overflow="hidden">
                <HStack p={5} gap={4} borderBottom="1px solid" borderColor="neutral.200">
                    <Flex w="10" h="10" align="center" justify="center" bg="success.50" color="success.700" borderRadius="md"><FiBox /></Flex>
                    <Box>
                        <Text fontWeight="bold">Edit Product</Text>
                        <Text fontSize="sm" color="neutral.600">{product.name}</Text>
                    </Box>
                </HStack>
                <Box p={5}>
                    <GeneralInfo
                        register={register}
                        control={control}
                        errors={errors}
                        unitOptions={unitOptions}
                        selectedDesignation={product.designation ?? null}
                    />
                </Box>
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={3} p={5} borderTop="1px solid" borderColor="neutral.200">
                    <Button type="button" variant="secondary" onClick={() => navigate(`/products/${id}`)}>Cancel</Button>
                    <Button type="submit" disabled={updateMutation.isPending}>{updateMutation.isPending ? "Saving..." : "Save Changes"}</Button>
                </SimpleGrid>
            </Box>
        </Box>
    )
}

export default EditProductPage