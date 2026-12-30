import { specificationApi } from "@/api/specification.api"
import BreadcrumbNavigation from "@/shared/components/molecules/breadcrumbNavigation"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import { useCanManageProcurement } from "@/shared/hooks/usePermissions"
import type {
    Specification,
    UpdateSpecificationDTO,
} from "@/shared/types/specification.types"
import { Box, Flex, Spinner, Text } from "@chakra-ui/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate, useParams } from "react-router-dom"
import {
    toFormValues,
    toUpdateSpecificationPayload,
} from "../specificationForm/specificationForm.utils"
import type { SpecificationForm } from "../specificationForm/types"
import SpecificationDetailHeader from "./SpecificationDetailHeader"
import SpecificationEditForm from "./SpecificationEditForm"
import SpecificationOverview from "./SpecificationOverview"
import Modal from "@/shared/components/molecules/modal"
import { isLocked } from "../specification.utils"
import PublishSpecificationModal from "./PublishSpecificationModal"
import DocumentsCard from "@/shared/components/organisms/DocumentsCard"

const SpecificationDetailPage = () => {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const canManage = useCanManageProcurement()
    const [isEditing, setIsEditing] = useState(false)
    const [publishOpen, setPublishOpen] = useState(false)
    const [nextStatus, setNextStatus] = useState<
        "VALIDATED" | "ATTRIBUTED" | null
    >(null)

    const {
        data: specification,
        isLoading,
        isError,
    } = useQuery<Specification>({
        queryKey: ["specifications", id],
        queryFn: () => specificationApi.getById(String(id)),
        enabled: Boolean(id),
    })

    const {
        register,
        handleSubmit,
        reset,
        control,
        getValues,
        formState: { errors, isDirty },
    } = useForm<SpecificationForm>({
        mode: "onBlur",
    })

    useEffect(() => {
        if (specification) reset(toFormValues(specification))
    }, [reset, specification])

    const updateMutation = useMutation({
        mutationFn: (payload: UpdateSpecificationDTO) =>
            specificationApi.update(String(id), payload),
        onSuccess: (updatedSpecification) => {
            queryClient.setQueryData(
                ["specifications", id],
                updatedSpecification,
            )
            queryClient.invalidateQueries({ queryKey: ["specifications"] })
            queryClient.invalidateQueries({ queryKey: ["lots"] })
            queryClient.invalidateQueries({ queryKey: ["designations"] })
            toaster.create({
                title: "Cahier de charge modifie",
                description: `${updatedSpecification.type} ${updatedSpecification.year} a ete mis a jour.`,
                type: "success",
            })
            setIsEditing(false)
        },
        onError: () => {
            toaster.create({
                title: "Erreur",
                description: "Impossible de modifier le cahier de charge.",
                type: "error",
            })
        },
    })
    const statusMutation = useMutation({
        mutationFn: (status: "VALIDATED" | "ATTRIBUTED") =>
            specificationApi.updateStatus(Number(id), status),
        onSuccess: (updated) => {
            queryClient.setQueryData(["specifications", id], updated)
            queryClient.invalidateQueries({ queryKey: ["specifications"] })
            toaster.create({
                title:
                    updated.status === "VALIDATED"
                        ? "Cahier validé"
                        : "Cahier attribué",
                type: "success",
            })
            setNextStatus(null)
        },
        onError: () => {
            toaster.create({
                title: "Erreur",
                description: "Impossible de changer le statut.",
                type: "error",
            })
        },
    })
    if (isLoading) {
        return (
            <Flex h="64" align="center" justify="center">
                <Spinner color="primary.500" />
            </Flex>
        )
    }

    if (isError || !specification) {
        return (
            <Box p={6} bg="error.50" borderRadius="xl">
                <Text color="error.600">Cahier de charge introuvable.</Text>
            </Box>
        )
    }

    const handleCancelEdit = () => {
        if (!isDirty || window.confirm("Discard specification changes?")) {
            reset(toFormValues(specification))
            setIsEditing(false)
        }
    }

    const onSubmit = (data: SpecificationForm) => {
        if (
            specification.status === "PUBLISHED" &&
            !window.confirm(
                "Ce cahier est publié. Après modification, il devra être republié. Continuer ?",
            )
        )
            return
        updateMutation.mutate(toUpdateSpecificationPayload(data))
    }

    return (
        <Box p={{ base: 4, md: 6 }}>
            <BreadcrumbNavigation
                mb={4}
                items={[
                    { label: "Dashboard", href: "/" },
                    { label: "Specifications", href: "/specifications" },
                    {
                        label: `${specification.type} ${specification.year}`,
                        isCurrentPage: true,
                    },
                ]}
            />

            <SpecificationDetailHeader
                isEditing={isEditing}
                specification={specification}
                onBack={() => navigate("/specifications")}
                {...(canManage &&
                    !isLocked(specification.status) && {
                        onEdit: () => setIsEditing(true),
                    })}
                {...(canManage &&
                    specification.status === "DRAFT" && {
                        onPublish: () => setPublishOpen(true),
                    })}
                {...(canManage &&
                    specification.status === "PUBLISHED" && {
                        onValidate: () => setNextStatus("VALIDATED"),
                    })}
                {...(canManage &&
                    specification.status === "VALIDATED" && {
                        onAttribute: () => setNextStatus("ATTRIBUTED"),
                    })}
            />

            {isEditing ? (
                <SpecificationEditForm
                    control={control}
                    specification={specification}
                    errors={errors}
                    getValues={getValues}
                    handleSubmit={handleSubmit}
                    isPending={updateMutation.isPending}
                    onCancel={handleCancelEdit}
                    onSubmit={onSubmit}
                    register={register}
                />
            ) : (
                <SpecificationOverview specification={specification} />
            )}
            <DocumentsCard
                target={{ specificationsId: specification.id }}
                kinds={["SPECIFICATION", "OTHER"]}
                canManage={canManage}
            />
            {publishOpen && (
                <PublishSpecificationModal
                    specification={specification}
                    onClose={() => setPublishOpen(false)}
                />
            )}

            <Modal
                open={nextStatus !== null}
                onClose={() => {
                    if (!statusMutation.isPending) setNextStatus(null)
                }}
                title={
                    nextStatus === "VALIDATED"
                        ? "Valider le cahier"
                        : "Attribuer le cahier"
                }
                description="Après cette étape, le cahier ne pourra plus être modifié."
                confirmLabel={
                    nextStatus === "VALIDATED" ? "Valider" : "Attribuer"
                }
                isConfirmLoading={statusMutation.isPending}
                onConfirm={() => {
                    if (nextStatus) statusMutation.mutate(nextStatus)
                }}
            >
                <Text fontSize="sm" color="neutral.700">
                    {nextStatus === "VALIDATED"
                        ? "Les offres ont été évaluées et un fournisseur a été retenu ?"
                        : "Le fournisseur a accepté le cahier ? Des marchés pourront ensuite être créés."}
                </Text>
            </Modal>
        </Box>
    )
}

export default SpecificationDetailPage
