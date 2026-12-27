import { useState, type ReactNode } from "react"
import { Box, chakra, Flex, HStack, SimpleGrid, Text } from "@chakra-ui/react"
import { useQueryClient } from "@tanstack/react-query"
import { Controller, useForm, useWatch } from "react-hook-form"
import Button from "@/shared/components/atoms/button"
import ProviderSelect from "@/shared/components/molecules/Forms/ProviderSelect"
import TextField from "@/shared/components/molecules/Forms/textField"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import { useI18n } from "@/shared/i18n/useI18n"
import type { Lot } from "@/shared/types/lot.types"
import { getApiErrorCode, getApiFieldErrors } from "@/shared/utils/apiError"
import {
    useEligibleLotCount,
    useMarketLot,
} from "@/shared/hooks/useMarketQueries"
import { formatDuration, marketErrorKey } from "../../market.utils"
import MarketLotField, { SelectedSpecification } from "./MarketLotField"
import { MARKET_FORM_FIELDS, type MarketFormValues } from "./marketForm.types"

type Props = {
    defaultValues: MarketFormValues
    submitLabel: string
    submittingLabel: string
    // Called only with a lot that has a Cahier de Charge. Throw to report an API error.
    onSubmit: (values: MarketFormValues, lotId: number) => Promise<void>
    onCancel: () => void
    // Replacement: the lot is inherited from the replaced market and cannot change.
    lockedLot?: Lot | undefined
    // Replacement: the replaced market's provider, which may not be chosen again.
    excludedProvider?: { id: string; company: string } | undefined
}

const Section = ({
    title,
    children,
}: {
    title: string
    children: ReactNode
}) => (
    <Box as="fieldset" border="none" p={0} m={0} minW={0}>
        <Text
            as="legend"
            fontSize="md"
            fontWeight="semibold"
            color="neutral.900"
            mb={4}
        >
            {title}
        </Text>
        {children}
    </Box>
)

const LockedLot = ({ lot }: { lot: Lot }) => {
    const { t } = useI18n()

    return (
        <Box>
            <Text
                fontSize="sm"
                fontWeight="medium"
                color="neutral.700"
                mb={1.5}
            >
                {t("markets.form.lot")}
            </Text>
            <Box
                px={3}
                py={2}
                bg="neutral.50"
                border="1px solid"
                borderColor="neutral.200"
                borderRadius="md"
            >
                <Text fontSize="sm" color="neutral.900">
                    {lot.name}
                </Text>
            </Box>
            <Text fontSize="xs" color="neutral.500" mt={1}>
                {t("markets.replace.lotLocked")}
            </Text>
            <SelectedSpecification lot={lot} />
        </Box>
    )
}

const MarketForm = ({
    defaultValues,
    submitLabel,
    submittingLabel,
    onSubmit,
    onCancel,
    lockedLot,
    excludedProvider,
}: Props) => {
    const { t } = useI18n()
    const queryClient = useQueryClient()
    const eligible = useEligibleLotCount()

    const {
        control,
        register,
        handleSubmit,
        setError,
        clearErrors,
        getValues,
        formState: { errors, isSubmitting },
    } = useForm<MarketFormValues>({ mode: "onBlur", defaultValues })

    const [startDate, endDate] = useWatch({
        control,
        name: ["startDate", "endDate"],
    })

    // Lot picked in this session; `undefined` until the user picks one.
    const [pickedLot, setPickedLot] = useState<Lot | null | undefined>(
        undefined,
    )
    // A lot passed in (e.g. from /markets/create?lotId=) is loaded to check its Cahier de Charge.
    const initialLot = useMarketLot(
        !lockedLot && pickedLot === undefined && defaultValues.lotId !== null
            ? defaultValues.lotId
            : undefined,
    )
    const selectedLot =
        lockedLot ??
        (pickedLot !== undefined ? pickedLot : (initialLot.data ?? null))

    const required = (field: string) => t("validation.required", { field })

    // A market needs a lot whose Cahier de Charge is attributed.
    const lotNotReady =
        selectedLot !== null &&
        (!selectedLot.specificationsId ||
            selectedLot.specifications?.status !== "ATTRIBUTED")

    const lotError =
        errors.lotId?.message ??
        (lotNotReady ? t("markets.form.lotNotReady") : undefined)

    const noEligibleLots = !lockedLot && eligible.data === 0

    const applyServerError = (error: unknown) => {
        const code = getApiErrorCode(error)

        if (
            code === "MARKET_LOT_WITHOUT_SPECIFICATION" ||
            code === "MARKET_SPECIFICATION_NOT_ATTRIBUTED"
        ) {
            setError("lotId", { message: t(`markets.errors.${code}`) })
            void queryClient.invalidateQueries({ queryKey: ["lots"] })
        } else if (code === "MARKET_ALREADY_EXISTS") {
            setError("marketNumber", {
                message: t("markets.errors.MARKET_ALREADY_EXISTS"),
            })
        } else if (code === "REPLACEMENT_SAME_PROVIDER") {
            setError("providerId", {
                message: t("markets.errors.REPLACEMENT_SAME_PROVIDER"),
            })
        } else if (code === "INVALID_CONTRACT_PERIOD") {
            setError("endDate", {
                message: t("markets.errors.INVALID_CONTRACT_PERIOD"),
            })
        } else if (code === "VALIDATION_FAILED") {
            for (const issue of getApiFieldErrors(error)) {
                const field = MARKET_FORM_FIELDS.find(
                    (name) => issue.field === `body.${name}`,
                )
                if (field)
                    setError(field, {
                        message: t("markets.errors.invalidValue"),
                    })
            }
        }

        toaster.create({
            title: t("markets.toast.saveError"),
            description: t(marketErrorKey(error, "markets.errors.generic")),
            type: "error",
        })
    }

    const submit = handleSubmit(async (values) => {
        const lotId = lockedLot?.id ?? values.lotId

        // Never send a lot without a Cahier de Charge; the backend would refuse it anyway.
        if (!selectedLot || lotId === null || selectedLot.id !== lotId) {
            setError("lotId", { message: required(t("markets.form.lot")) })
            return
        }

        if (lotNotReady) {
            setError("lotId", { message: t("markets.form.lotNotReady") })
            return
        }

        try {
            await onSubmit(values, selectedLot.id)
        } catch (error: unknown) {
            applyServerError(error)
        }
    })

    const duration = formatDuration(t, startDate, endDate)

    return (
        <chakra.form
            noValidate
            onSubmit={(event) => void submit(event)}
            bg="white"
            border="1px solid"
            borderColor="neutral.200"
            borderRadius="xl"
            boxShadow="sm"
        >
            <Flex direction="column" gap={8} p={{ base: 4, md: 6 }}>
                <Section title={t("markets.form.sectionGeneral")}>
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                        <TextField
                            id="market-number"
                            label={t("markets.form.marketNumber")}
                            placeholder={t(
                                "markets.form.marketNumberPlaceholder",
                            )}
                            required
                            showRequiredIndicator
                            error={errors.marketNumber?.message}
                            {...register("marketNumber", {
                                required: required(
                                    t("markets.form.marketNumber"),
                                ),
                                validate: (value) =>
                                    value.trim().length > 0 ||
                                    required(t("markets.form.marketNumber")),
                            })}
                        />
                        <TextField
                            id="market-date"
                            type="date"
                            label={t("markets.form.date")}
                            required
                            showRequiredIndicator
                            error={errors.date?.message}
                            {...register("date", {
                                required: required(t("markets.form.date")),
                            })}
                        />
                    </SimpleGrid>
                </Section>

                <Section title={t("markets.form.sectionPeriod")}>
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                        <TextField
                            id="market-start-date"
                            type="date"
                            label={t("markets.form.startDate")}
                            required
                            showRequiredIndicator
                            error={errors.startDate?.message}
                            {...register("startDate", {
                                required: required(t("markets.form.startDate")),
                            })}
                        />
                        <TextField
                            id="market-end-date"
                            type="date"
                            label={t("markets.form.endDate")}
                            helper={t("markets.form.endDateHelper")}
                            required
                            showRequiredIndicator
                            error={errors.endDate?.message}
                            {...register("endDate", {
                                required: required(t("markets.form.endDate")),
                                validate: (value) => {
                                    const start = getValues("startDate")
                                    return (
                                        !start ||
                                        !value ||
                                        value > start ||
                                        t(
                                            "markets.errors.INVALID_CONTRACT_PERIOD",
                                        )
                                    )
                                },
                            })}
                        />
                    </SimpleGrid>
                    <Text
                        mt={3}
                        fontSize="sm"
                        color="neutral.600"
                        aria-live="polite"
                    >
                        {t("markets.form.duration")}:{" "}
                        <Text
                            as="span"
                            fontWeight="semibold"
                            color="neutral.900"
                        >
                            {duration}
                        </Text>
                    </Text>
                </Section>

                <Section title={t("markets.form.sectionAttribution")}>
                    <SimpleGrid
                        columns={{ base: 1, md: 2 }}
                        gap={4}
                        alignItems="start"
                    >
                        <Controller
                            control={control}
                            name="providerId"
                            rules={{
                                required: required(t("markets.form.provider")),
                                validate: (value) =>
                                    !excludedProvider ||
                                    value !== excludedProvider.id ||
                                    t(
                                        "markets.errors.REPLACEMENT_SAME_PROVIDER",
                                    ),
                            }}
                            render={({ field }) => (
                                <ProviderSelect
                                    label={t("markets.form.provider")}
                                    placeholder={t(
                                        "markets.form.providerPlaceholder",
                                    )}
                                    error={errors.providerId?.message}
                                    {...(excludedProvider && {
                                        helper: t(
                                            "markets.replace.providerHelper",
                                            {
                                                provider:
                                                    excludedProvider.company,
                                            },
                                        ),
                                    })}
                                    required
                                    showRequiredIndicator
                                    value={field.value}
                                    onBlur={field.onBlur}
                                    onChange={(provider) =>
                                        field.onChange(provider?.id ?? "")
                                    }
                                />
                            )}
                        />
                        {lockedLot ? (
                            <LockedLot lot={lockedLot} />
                        ) : (
                            <MarketLotField
                                control={control}
                                error={lotError}
                                selectedLot={selectedLot}
                                onLotChange={(lot) => {
                                    setPickedLot(lot)
                                    clearErrors("lotId")
                                }}
                            />
                        )}
                    </SimpleGrid>
                    {lockedLot && lotNotReady && (
                        <Text
                            mt={3}
                            fontSize="sm"
                            color="error.600"
                            role="alert"
                        >
                            {t("markets.form.lotNotReady")}
                        </Text>
                    )}
                </Section>

                <Section title={t("markets.form.sectionVisas")}>
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                        <TextField
                            id="market-deposit-date"
                            type="date"
                            label={t("markets.form.depositDate")}
                            {...register("depositDate")}
                        />
                        <Box display={{ base: "none", md: "block" }} />
                        <TextField
                            id="market-visa-number-cm"
                            label={t("markets.form.visaNumberCM")}
                            placeholder="118/CM"
                            {...register("visaNumberCM")}
                        />
                        <TextField
                            id="market-visa-date-cm"
                            type="date"
                            label={t("markets.form.visaDateCM")}
                            {...register("visaDateCM")}
                        />
                        <TextField
                            id="market-visa-number-cf"
                            label={t("markets.form.visaNumberCF")}
                            placeholder="74/CF"
                            {...register("visaNumberCF")}
                        />
                        <TextField
                            id="market-visa-date-cf"
                            type="date"
                            label={t("markets.form.visaDateCF")}
                            {...register("visaDateCF")}
                        />
                    </SimpleGrid>
                </Section>
            </Flex>

            <HStack
                justify="flex-end"
                gap={3}
                px={{ base: 4, md: 6 }}
                py={4}
                bg="neutral.50"
                borderTop="1px solid"
                borderColor="neutral.200"
                borderBottomRadius="xl"
            >
                <Box w={{ base: "full", sm: "32" }}>
                    <Button
                        type="button"
                        variant="secondary"
                        disabled={isSubmitting}
                        onClick={onCancel}
                    >
                        {t("common.cancel")}
                    </Button>
                </Box>
                <Box w={{ base: "full", sm: "56" }}>
                    <Button
                        type="submit"
                        disabled={isSubmitting || noEligibleLots || lotNotReady}
                    >
                        {isSubmitting ? submittingLabel : submitLabel}
                    </Button>
                </Box>
            </HStack>
        </chakra.form>
    )
}

export default MarketForm
