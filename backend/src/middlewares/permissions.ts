import { Role } from "../generated/prisma/enums";
import { authorize } from "./role.middleware";

// Procurement data (designations, lots, products, providers,
// cahiers des charges, tendering, markets):
// ADMIN and SALES can change it, every role can read it.
export const ALL_ROLES = [Role.ADMIN, Role.SALES, Role.FINANCE, Role.ACCOUNTANT] as const;
export const PROCUREMENT_MANAGER_ROLES = [Role.ADMIN, Role.SALES] as const;

export const canReadProcurement = authorize(...ALL_ROLES);
export const canManageProcurement = authorize(...PROCUREMENT_MANAGER_ROLES);