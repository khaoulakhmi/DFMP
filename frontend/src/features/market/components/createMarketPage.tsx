import { Box, Text } from "@chakra-ui/react"
import { useNavigate, useSearchParams } from "react-router-dom"
import BreadcrumbNavigation from "@/shared/components/molecules/breadcrumbNavigation"
import { toaster } from "@/shared/components/molecules/toast/toaster-instance"
import { useI18n } from "@/shared/i18n/useI18n"
import { useCreateMarket } from "@/shared/hooks/useMarketQueries"
import MarketForm from "./form/MarketForm"
import { emptyMarketForm, toCreateMarketPayload } from "./form/marketForm.types"

// `?lotId=12` preselects a lot (used by the lot detail page).
const parseLotId = (value: string | null) => {
    const id = Number(value)
    return value !== null && Number.isInteger(id) && id > 0 ? id : null
}

const CreateMarketPage = () => {
    const { t } = useI18n()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const createMarket = useCreateMarket()
    const initialLotId = parseLotId(searchParams.get("lotId"))

    return (
        <Box>
            <BreadcrumbNavigation
                items={[
                    { label: t("dashboard"), href: "/" },
                    { label: t("markets.title"), href: "/markets" },
                    { label: t("markets.new"), isCurrentPage: true },
                ]}
            />

            <Box mb={6}>
                <Text as="h1" fontSize={{ base: "2xl", md: "3xl" }} fontWeight="bold" color="neutral.900">
                    {t("markets.new")}
                </Text>
                <Text mt={1} color="neutral.500">{t("markets.form.createDescription")}</Text>
            </Box>

            <MarketForm
                defaultValues={emptyMarketForm(initialLotId)}
                submitLabel={t("markets.form.submitCreate")}
                submittingLabel={t("markets.form.creating")}
                onCancel={() => navigate(-1)}
                onSubmit={async (values, lotId) => {
                    const market = await createMarket.mutateAsync(toCreateMarketPayload(values, lotId))
                    toaster.create({ title: t("markets.toast.created"), description: market.marketNumber, type: "success" })
                    navigate(`/markets/${market.id}`)
                }}
            />
        </Box>
    )
}

export default CreateMarketPage
