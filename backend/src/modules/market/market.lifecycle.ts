import type { DealStatus } from "../../generated/prisma/enums";
import { AppError, conflictError } from "../../utils/AppError";

/**
 * Contract lifecycle of a Market, derived on every read (never stored).
 *
 * It is separate from the approval status (`DealStatus`):
 * - PENDING_APPROVAL / REJECTED mirror the approval status;
 * - for APPROVED markets it follows the contract period:
 *   PERIOD_NOT_SET -> UPCOMING -> ACTIVE -> EXPIRING (last 90 days) -> EXPIRED.
 * - REPLACED wins over everything once a replacement Market exists.
 * Renewals are reported separately (`renewalCount`), since a renewed
 * contract can itself be active, expiring or expired.
 */

export const EXPIRING_WINDOW_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export type LifecycleStatus =
    | "PENDING_APPROVAL"
    | "REJECTED"
    | "REPLACED"
    | "PERIOD_NOT_SET"
    | "UPCOMING"
    | "ACTIVE"
    | "EXPIRING"
    | "EXPIRED";

export type LifecycleInput = {
    status: DealStatus;
    startDate: Date | null;
    endDate: Date | null;
    successor: { id: number } | null;
    _count: { renewals: number };
};

export type MarketLifecycle = {
    status: LifecycleStatus;
    renewalCount: number;
    // Whole days from today to the end date (0 on the last day, negative once expired).
    daysRemaining: number | null;
    canRenew: boolean;
    canReplace: boolean;
    canSetContractPeriod: boolean;
};

// Calendar day (UTC midnight). Contract dates are stored as UTC midnight.
export const startOfUtcDay = (date: Date) =>
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

const daysBetween = (from: Date, to: Date) =>
    Math.round((startOfUtcDay(to).getTime() - startOfUtcDay(from).getTime()) / DAY_MS);

// Adds calendar months; the day is clamped to the month's last day (31 Jan + 1 -> 28/29 Feb).
export const addMonths = (date: Date, months: number) => {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + months;
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)));
};

// ---- Errors -------------------------------------------------------------------

const badRequest = (code: string, message: string) => new AppError({ statusCode: 400, code, message });

export const lifecycleErrors = {
    notRenewable: () => conflictError("MARKET_NOT_RENEWABLE", "Only approved Markets can be renewed"),
    notReplaceable: () => conflictError("MARKET_NOT_REPLACEABLE", "Only approved or rejected Markets can be replaced"),
    alreadyReplaced: () => conflictError("MARKET_ALREADY_REPLACED", "This Market already has a replacement"),
    periodMissing: () => conflictError(
        "MARKET_CONTRACT_PERIOD_MISSING",
        "Record the Market's contract period before renewing or replacing it",
    ),
    periodAlreadySet: () => conflictError(
        "MARKET_CONTRACT_PERIOD_ALREADY_SET",
        "The contract period of this Market is already recorded",
    ),
    expired: () => conflictError(
        "MARKET_EXPIRED",
        "An expired Market cannot be renewed; create a new Market instead",
    ),
    changed: () => conflictError(
        "MARKET_CHANGED",
        "The Market's end date changed since it was loaded; reload and try again",
    ),
    sameProvider: () => conflictError(
        "REPLACEMENT_SAME_PROVIDER",
        "A replacement must use another provider; renew the Market to keep the same provider",
    ),
    invalidPeriod: () => badRequest("INVALID_CONTRACT_PERIOD", "The end date must be after the start date"),
    invalidRenewalEnd: () => badRequest(
        "INVALID_RENEWAL_END_DATE",
        "The new end date must be after the current end date",
    ),
};

// ---- Rules --------------------------------------------------------------------

export const isExpired = (endDate: Date, today: Date) => daysBetween(today, endDate) < 0;

// Throws the reason a Market cannot be renewed today.
export const assertCanRenew = (market: LifecycleInput, today: Date) => {
    if (market.status !== "APPROVED") throw lifecycleErrors.notRenewable();
    if (market.successor) throw lifecycleErrors.alreadyReplaced();
    if (!market.endDate) throw lifecycleErrors.periodMissing();
    if (isExpired(market.endDate, today)) throw lifecycleErrors.expired();
};

// Throws the reason a Market cannot get a replacement.
export const assertCanReplace = (market: LifecycleInput) => {
    if (market.status === "PENDING") throw lifecycleErrors.notReplaceable();
    if (market.successor) throw lifecycleErrors.alreadyReplaced();
    // A rejected deal never ran, so it needs no contract period to be re-awarded.
    if (market.status === "APPROVED" && !market.endDate) throw lifecycleErrors.periodMissing();
};

export const assertValidPeriod = (startDate: Date, endDate: Date) => {
    if (endDate.getTime() <= startDate.getTime()) throw lifecycleErrors.invalidPeriod();
};

const passes = (check: () => void) => {
    try {
        check();
        return true;
    } catch {
        return false;
    }
};

export const computeLifecycle = (market: LifecycleInput, today = new Date()): MarketLifecycle => {
    const daysRemaining = market.endDate ? daysBetween(today, market.endDate) : null;

    const status: LifecycleStatus = (() => {
        if (market.successor) return "REPLACED";
        if (market.status === "PENDING") return "PENDING_APPROVAL";
        if (market.status === "REJECTED") return "REJECTED";
        if (!market.startDate || !market.endDate || daysRemaining === null) return "PERIOD_NOT_SET";
        if (daysBetween(today, market.startDate) > 0) return "UPCOMING";
        if (daysRemaining < 0) return "EXPIRED";
        if (daysRemaining <= EXPIRING_WINDOW_DAYS) return "EXPIRING";
        return "ACTIVE";
    })();

    return {
        status,
        renewalCount: market._count.renewals,
        daysRemaining,
        canRenew: passes(() => assertCanRenew(market, today)),
        canReplace: passes(() => assertCanReplace(market)),
        canSetContractPeriod: !market.startDate && !market.endDate,
    };
};
