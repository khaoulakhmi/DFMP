import { productApi } from "@/api/product.api";
import Button from "@/shared/components/atoms/button";
import BreadcrumbNavigation from "@/shared/components/molecules/breadcrumbNavigation";
import { toaster } from "@/shared/components/molecules/toast/toaster-instance";
import { TVA, type CreateProductDTO } from "@/shared/types/product.types";
import { Box, Flex, Heading, Text, VStack } from "@chakra-ui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import GeneralInfo from "./steps/generalInformation";
import type { ProductForm } from "./types";

const UNIT_OPTIONS = [
  "Kg",
  "Litre",
  "Piece",
  "Boite",
  "Carton",
  "Sac",
  "Tonne",
  "m2",
  "m3",
  "Unite",
];

const CreateProductPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const defaultDesignationId = searchParams.get("designationId") ?? "";
  const defaultLotId = searchParams.get("lotId") ?? "";

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty },
  } = useForm<ProductForm>({
    mode: "onBlur",
    defaultValues: {
      name: "",
      unit: "Kg",
      tva: TVA.NINETEEN,
      designationId: defaultDesignationId,
    },
  });

  const createMutation = useMutation({
    mutationFn: productApi.create,
    onSuccess: (product) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["lots"] });
      queryClient.invalidateQueries({ queryKey: ["designations"] });
      toaster.create({
        title: "Product created",
        description: defaultLotId
          ? `${product.name} was created. Now add it to the lot with its quantities.`
          : `${product.name} has been created successfully.`,
        type: "success",
      });
      navigate(defaultLotId ? `/lots/${defaultLotId}` : "/products");
    },
    onError: () => {
      toaster.create({
        title: "Error",
        description: "Failed to create product. Please try again.",
        type: "error",
      });
    },
  });

  const handleCancel = () => {
    if (!isDirty || window.confirm("Discard unsaved changes?")) {
      navigate(-1);
    }
  };

  const onSubmit = (data: ProductForm) => {
    const payload: CreateProductDTO = {
      name: data.name.trim(),
      unit: data.unit.trim(),
      tva: data.tva,
      designationId: Number(data.designationId),
    };
    createMutation.mutate(payload);
  };

  return (
    <Box maxW="800px" mx="auto" px={{ base: 4, md: 6 }} py={6}>
      <BreadcrumbNavigation
        items={[
          { label: "Dashboard", href: "/" },
          { label: "Products", href: "/products" },
          { label: "New Product", isCurrentPage: true },
        ]}
        separator=">"
      />

      <VStack align="stretch" gap={1} mb={6}>
        <Heading size="lg" fontWeight="semibold">
          New Product
        </Heading>
        <Text color="text.secondary" fontSize="sm">
          Complete product details step by step.
        </Text>
      </VStack>

      <Box as="form" id="create-product-form" onSubmit={handleSubmit(onSubmit)}>
        <GeneralInfo
          register={register}
          control={control}
          errors={errors}
          unitOptions={UNIT_OPTIONS}
        />

        <Flex
          justify="space-between"
          align={{ base: "stretch", sm: "center" }}
          gap={3}
          mt={5}
          direction={{ base: "column", sm: "row" }}
        >
          <Box w={{ base: "full", sm: "32" }}>
            <Button
              type="button"
              variant="secondary"
              disabled={createMutation.isPending}
              onClick={handleCancel}
            >
              Cancel
            </Button>
          </Box>
          <Box w={{ base: "full", sm: "40" }}>
            <Button
              type="submit"
              form="create-product-form"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Creating..." : "Create Product"}
            </Button>
          </Box>
        </Flex>
      </Box>
    </Box>
  );
};

export default CreateProductPage;
