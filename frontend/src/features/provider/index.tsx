import Tabs from "@/shared/components/molecules/tabs"
import BreadcrumbNavigation from "@/shared/components/molecules/breadcrumbNavigation"
import CreateProviderPage from "@/features/provider/components/createProviderPage"
import ProviderList from "@/features/provider/components/providerList"
import { Box } from "@chakra-ui/react"
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom"
import { useI18n } from "@/shared/i18n/useI18n"
import { useCanManageProcurement } from "@/shared/hooks/usePermissions"

const Provider = () => {
    const navigate = useNavigate()
    const location = useLocation()
    const { t } = useI18n()
    const canManage = useCanManageProcurement()
    const isEditPage = location.pathname.includes("/edit")
    const activeTab = location.pathname.endsWith("/create") ? "create" : "list"
    const breadcrumbItems =
        activeTab === "create"
            ? [
                { label: t("dashboard"), href: "/" },
                { label: t("providers"), href: "/providers" },
                { label: t("providers.add"), isCurrentPage: true },
            ]
            : [
                { label: t("dashboard"), href: "/" },
                { label: t("providers"), isCurrentPage: true },
            ]

    // The create form is a tab here, not an <Outlet />, so the route guard does not cover it.
    if (activeTab === "create" && !canManage) {
        return <Navigate to="/providers" replace />
    }

    if (isEditPage) {
        return (
            <Box p={{ base: 4, md: 6 }}>
                <Outlet />
            </Box>
        )
    }

    return (
        <Box p={{ base: 4, md: 6 }}>
            <BreadcrumbNavigation
                mb={4}
                items={breadcrumbItems}
            />

            <Tabs
                variant="underline"
                value={activeTab}
                onValueChange={(details) => {
                    navigate(details.value === "create" ? "/providers/create" : "/providers")
                }}
                options={[
                    {
                        label: t("providers.list"),
                        value: "list",
                        content: <ProviderList />,
                    },
                    ...(canManage ? [{
                        label: t("providers.add"),
                        value: "create",
                        content: <CreateProviderPage />,
                    }] : []),
                ]}
            />
        </Box>
    )
}

export default Provider
