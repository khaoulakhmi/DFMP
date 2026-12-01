import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom"

import AuthGuard from "@/app/guards/AuthGuard"
import GuestGuard from "@/app/guards/GuestGuard"
import RoleGuard from "@/app/guards/RoleGuard"
import AuthPage from "@/features/auth"
import Dashboard from "@/features/dashboard"
import Designation from "@/features/designation"
import EditDesignationPage from "@/features/designation/components/editDesignationPage"
import DesignationExplorer from "@/features/designation/components/designationExplorer"
import Lot from "@/features/lot"
import LotDetailPage from "@/features/lot/components/lotDetail"
import NotFound from "@/features/notFound"
import Product from "@/features/product"
import ProductDetailPage from "@/features/product/components/ProductDetailPage"
import EditProductPage from "@/features/product/components/EditProductPage"
import Provider from "@/features/provider"
import CreateProviderPage from "@/features/provider/components/createProviderPage"
import EditProviderPage from "@/features/provider/components/editProviderPage"
import ProviderList from "@/features/provider/components/providerList"
import Specifications from "@/features/specifications"
import CreateSpecificationPage from "@/features/specifications/components/CreateSpecificationPage"
import SpecificationDetailPage from "@/features/specifications/components/SpecificationDetailPage"
import UsersPage from "@/features/users"
import EditUserPage from "@/features/users/components/editUserPage"
import AuthLayout from "@/layouts/AuthLayout"
import DashboardLayout from "@/layouts/DashboardLayout"
import RootLayout from "@/layouts/RootLayout"
import CreateProductPage from "@/features/product/components/createProduct"
import MarketsPage from "@/features/market"
import CreateMarketPage from "@/features/market/components/createMarketPage"
import MarketDetailPage from "@/features/market/components/MarketDetailPage"
import ReplaceMarketPage from "@/features/market/components/ReplaceMarketPage"
import { ADMIN_ONLY, ALL_ROLES, PROCUREMENT_MANAGER_ROLES } from "@/shared/hooks/usePermissions"

const paths = {
    auth: "/auth",
    dashboard: "/",
    users: "/users",
    userCreate: "/users/create",
    userEdit: "/users/:id/edit",
    providers: "/providers",
    providerCreate: "create",
    providerEdit: ":id/edit",
    lots: "/lots",
    lotDetails: "/lots/:id",
    products: "/products",
    productDetails: "/products/:id",
    productCreate: "/products/create",
    productEdit: "/products/:id/edit",
    designations: "/designations",
    designationCreate: "create",
    designationEdit: ":id/edit",
    specifications: "/specifications",
    specificationCreate: "create",
    specificationDetails: ":id",
    markets: "/markets",
    marketDetails: "/markets/:id",
    marketCreate: "/markets/create",
    marketReplace: "/markets/:id/replace",
} as const

const guestRoutes: RouteObject[] = [
    {
        element: <GuestGuard />,
        children: [
            {
                path: paths.auth,
                element: <AuthLayout />,
                children: [{ index: true, element: <AuthPage /> }],
            },
        ],
    },
]

const adminRoutes: RouteObject = {
    element: <RoleGuard allowedRoles={ADMIN_ONLY} />,
    children: [
        { path: paths.users, element: <UsersPage /> },
        { path: paths.userCreate, element: <Navigate to="/users?tab=create" replace /> },
        { path: paths.userEdit, element: <EditUserPage /> },
    ],
}

// Wraps the pages that change data: Finance/Accountant are sent back if they type the URL.
const managersOnly = (children: RouteObject[]): RouteObject => ({
    element: <RoleGuard allowedRoles={PROCUREMENT_MANAGER_ROLES} />,
    children,
})

// Every role can read procurement data; only ADMIN and SALES can change it.
const procurementRoutes: RouteObject = {
    element: <RoleGuard allowedRoles={ALL_ROLES} />,
    children: [
        {
            path: paths.providers,
            element: <Provider />,
            children: [
                { index: true, element: <ProviderList /> },
                managersOnly([
                    { path: paths.providerCreate, element: <CreateProviderPage /> },
                    { path: paths.providerEdit, element: <EditProviderPage /> },
                ]),
            ],
        },
        {
            path: paths.designations,
            element: <Designation />,
            children: [
                { index: true, element: <DesignationExplorer /> },
                { path: paths.designationCreate, element: <Navigate to="/designations" replace /> },
                managersOnly([
                    { path: paths.designationEdit, element: <EditDesignationPage /> },
                ]),
            ],
        },
        {
            path: paths.specifications,
            element: <Specifications />,
            children: [
                managersOnly([
                    { path: paths.specificationCreate, element: <CreateSpecificationPage /> },
                ]),
                { path: paths.specificationDetails, element: <SpecificationDetailPage /> },
            ],
        },
        { path: paths.lots, element: <Lot /> },
        { path: paths.lotDetails, element: <LotDetailPage /> },
        { path: paths.products, element: <Product /> },
        { path: paths.productDetails, element: <ProductDetailPage /> },
        { path: paths.markets, element: <MarketsPage /> },
        { path: paths.marketDetails, element: <MarketDetailPage /> },
        managersOnly([
            { path: paths.productCreate, element: <CreateProductPage /> },
            { path: paths.productEdit, element: <EditProductPage /> },
            { path: paths.marketCreate, element: <CreateMarketPage /> },
            { path: paths.marketReplace, element: <ReplaceMarketPage /> },
        ]),
    ],
}

const protectedRoutes: RouteObject[] = [
    {
        element: <AuthGuard />,
        children: [
            {
                element: <DashboardLayout />,
                children: [
                    { path: paths.dashboard, element: <Dashboard /> },
                    adminRoutes,
                    procurementRoutes,
                ],
            },
        ],
    },
]

export const router = createBrowserRouter([
    {
        element: <RootLayout />,
        children: [
            ...guestRoutes,
            ...protectedRoutes,
            { path: "*", element: <NotFound /> },
        ],
    },
])
