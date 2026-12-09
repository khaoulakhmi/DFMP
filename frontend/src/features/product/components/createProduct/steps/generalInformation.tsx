import { Box, Separator, SimpleGrid, Text, VStack } from "@chakra-ui/react";
import TextField from "@/shared/components/molecules/Forms/textField";
import SelectField from "@/shared/components/molecules/Forms/selectField";
import DesignationSelect from "@/shared/components/molecules/Forms/DesignationSelect";
import {
  Controller,
  type Control,
  type UseFormRegister,
  type FieldErrors,
} from "react-hook-form";
import type { ProductForm } from "../types";
import { TVA } from "@/shared/types/product.types";
import type { Designation } from "@/shared/types/designation.types"

interface GeneralStepProps {
  register: UseFormRegister<ProductForm>;
  control: Control<ProductForm>;
  errors: FieldErrors<ProductForm>;
  unitOptions: string[];
  selectedDesignation?: Designation | null
}

const required = (label: string) => `${label} is required`;

const GeneralStep = ({
  register,
  control,
  errors,
  unitOptions,
  selectedDesignation,
}: GeneralStepProps) => {
  return (
    <VStack gap={4} align="stretch">
      <Text
        fontWeight="medium"
        fontSize="sm"
        color="text.secondary"
        textTransform="uppercase"
        letterSpacing="wider"
      >
        General
      </Text>

      <Separator />

      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
        <TextField
          label="Product name"
          error={errors.name?.message}
          required
          showRequiredIndicator
          {...register("name", {
            required: required("Product name"),
          })}
        />

        <SelectField
          label="Unit"
          error={errors.unit?.message}
          required
          showRequiredIndicator
          {...register("unit", {
            required: required("Unit"),
          })}
        >
          {unitOptions.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="TVA"
          error={errors.tva?.message}
          required
          showRequiredIndicator
          {...register("tva", { required: required("TVA") })}
        >
          <option value={TVA.ZERO}>0%</option>
          <option value={TVA.NINE}>9%</option>
          <option value={TVA.NINETEEN}>19%</option>
        </SelectField>
      </SimpleGrid>

      <Controller
        control={control}
        name="designationId"
        rules={{ required: required("Designation") }}
        render={({ field }) => (
          <DesignationSelect
            label="Designation"
            placeholder="Select designation"
            error={errors.designationId?.message}
            selectedItem={selectedDesignation ?? null}
            required
            showRequiredIndicator
            value={field.value}
            onChange={(designation) =>
              field.onChange(designation ? String(designation.id) : "")
            }
            onBlur={field.onBlur}
          />
        )}
      />

      <Box
        px={3}
        py={2}
        bg="blue.50"
        borderRadius="md"
        borderLeft="3px solid"
        borderColor="blue.400"
      >
        <Text fontSize="xs" color="blue.700">
            Quantities and prices are set per lot: add this product to a lot from the lot page.
        </Text>
      </Box>
    </VStack>
  );
};

export default GeneralStep;
