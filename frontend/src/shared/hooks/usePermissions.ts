import { useAuth } from "@/shared/context/useAuth"
import { Role } from "@/shared/types/user.type"

// Same rule as backend/src/middlewares/permissions.ts:
// ADMIN and SALES change procurement data, every role can read it.
export const ALL_ROLES: readonly Role[] = [Role.ADMIN, Role.SALES, Role.FINANCE, Role.ACCOUNTANT]
export const PROCUREMENT_MANAGER_ROLES: readonly Role[] = [Role.ADMIN, Role.SALES]
export const ADMIN_ONLY: readonly Role[] = [Role.ADMIN]

export const useHasRole = (roles: readonly Role[]) => {
    const { user } = useAuth()
    return Boolean(user && roles.includes(user.role))
}

// Use this to show or hide Add / Edit / Delete buttons.
export const useCanManageProcurement = () => useHasRole(PROCUREMENT_MANAGER_ROLES)