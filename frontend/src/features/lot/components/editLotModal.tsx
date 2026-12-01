import { lotApi } from "@/api/lot.api"
import Button from "@/shared/components/atoms/button"
import TextField from "@/shared/components/molecules/Forms/textField"
import DesignationSelect from "@/shared/components/molecules/Forms/DesignationSelect"
import Modal from "@/shared/components/molecules/modal"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import type { Lot, UpdateLotDTO } from "@/shared/types/lot.types"
import { Box, HStack, VStack } from "@chakra-ui/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"

const required = (label: string) => `${label} is required`

type LotForm = {
    name: string
    designationId: string
}

interface EditLotModalProps {
    open: boolean
    onClose: () => void
    lot: Lot
}
const toForm = (lot: Lot): LotForm => ({
        name: lot.name,
        designationId: String(lot.designationId),
    })
const EditLotModal = ({ open, onClose, lot }: EditLotModalProps) => {
    const queryClient = useQueryClient()

    
    const { register, handleSubmit, reset, control, formState: { errors, isDirty } } = useForm<LotForm>({
        mode: "onBlur",
        defaultValues: toForm(lot),
    })

    useEffect(() => {
        if (open) {
            reset(toForm(lot))
        }
    }, [lot, open, reset])

    const updateMutation = useMutation({
        mutationFn: (payload: UpdateLotDTO) => lotApi.update(lot.id, payload),
        onSuccess: (updated) => {
            // ["lots"] also refreshes the detail page, whose key is ["lots", id].
            queryClient.invalidateQueries({ queryKey: ["lots"] })
            queryClient.invalidateQueries({ queryKey: ["designations"] })
            toaster.create({
                title: "Lot updated",
                description: `${updated.name} has been saved.`,
                type: "success",
            })
            onClose()
        },
        onError: () => {
            toaster.create({
                title: "Error",
                description: "Failed to update lot. Please try again.",
                type: "error",
            })
        },
    })

    const handleClose = () => {
        if (!isDirty || window.confirm("Discard your changes?")) onClose()
    }

    const onSubmit = (data: LotForm) => {
        const payload: UpdateLotDTO = {
            name: data.name.trim(),
            designationId: Number(data.designationId),
        }
        updateMutation.mutate(payload)
    }

    return (
        <Modal
            open={open}
            onClose={handleClose}
            title="Edit Lot"
            description="Update the details of this lot."
            closeOnInteractOutside={!isDirty && !updateMutation.isPending}
            closeOnEscape={!updateMutation.isPending}
            footer={(
                <HStack gap={3} justify="flex-end" w="full" wrap="wrap">
                    <Box w={{ base: "full", sm: "32" }}>
                        <Button type="button" variant="secondary" disabled={updateMutation.isPending} onClick={handleClose}>
                            Cancel
                        </Button>
                    </Box>
                    <Box w={{ base: "full", sm: "36" }}>
                        <Button type="submit" form="edit-lot-form" disabled={updateMutation.isPending}>
                            {updateMutation.isPending ? "Saving..." : "Save changes"}
                        </Button>
                    </Box>
                </HStack>
            )}
        >
            <Box as="form" id="edit-lot-form" onSubmit={handleSubmit(onSubmit)}>
                <VStack gap={5} align="stretch">
                    <TextField
                        label="Lot name"
                        placeholder="e.g. Lot 02 - Produits laitiers"
                        error={errors.name?.message}
                        required
                        showRequiredIndicator
                        {...register("name", {
                            required: required("Lot name"),
                            minLength: { value: 2, message: "Lot name must be at least 2 characters" },
                        })}
                    />
                    <Controller
                        control={control}
                        name="designationId"
                        rules={{
                            required: required("Designation"),
                            validate: value => Number(value) > 0 || "Select a designation",
                        }}
                        render={({ field }) => (
                            <DesignationSelect
                                label="Designation"
                                placeholder="Select designation"
                                error={errors.designationId?.message}
                                required
                                showRequiredIndicator
                                value={field.value}
                                onChange={designation => field.onChange(designation ? String(designation.id) : "")}
                                onBlur={field.onBlur}
                            />
                        )}
                    />
                </VStack>
            </Box>
        </Modal>
    )
}

export default EditLotModal
