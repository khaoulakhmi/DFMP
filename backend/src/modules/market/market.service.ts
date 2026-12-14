import prisma from "../../config/prisma";
import type { Prisma } from "../../generated/prisma/client";
import type { MarketListQuery, SetMarketItemsDTO } from "./market.validation";
import { toDate, toMarketUpdateData } from "./market.data";
import { pageToSkip, paginate } from "../../utils/pagination";
import type {
    ContractPeriodDTO,
    CreateMarketDTO,
    RenewMarketDTO,
    ReplaceMarketDTO,
    UpdateMarketDTO,
    UpdateMarketStatusDTO,
} from "./market.types";

import {
    conflictError,
    notFoundError,
    resourceInUseError,
} from "../../utils/AppError";
import { runSerializableTransaction } from "../../utils/transaction";
import { assertLotHasSpecification } from "./market.rules";
import {
    addMonths,
    assertCanRenew,
    assertCanReplace,
    assertValidPeriod,
    computeLifecycle,
    lifecycleErrors,
    startOfUtcDay,
} from "./market.lifecycle";
import { computeMarketAmounts, setMarketItems } from "./market.items";

// Summary of a linked Market (predecessor / replacement).
const linkedMarketSelect = {
    select: {
        id: true,
        marketNumber: true,
        status: true,
        startDate: true,
        endDate: true,
        provider: { select: { id: true, name: true, company: true } },
    },
} satisfies Prisma.MarketDefaultArgs;

// Return small relationship summaries instead of entire related records.
const marketInclude = {
    provider: {
        select: {
            id: true,
            name: true,
            company: true,
        },
    },
    lot: {
        select: {
            id: true,
            name: true,
        },
    },
    predecessor: linkedMarketSelect,
    successor: linkedMarketSelect,
    _count: {
        select: {
            invoices: true,
            renewals: true,
        },
    },
} satisfies Prisma.MarketInclude;

// The detail view also returns the full renewal history, newest first.
const marketDetailInclude = {
    ...marketInclude,
    lot: {
        select: { id: true, name: true, _count: { select: { items: true } } },
    },
    renewals: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] },
    items: {
        include: { lotItem: { include: { product: true } } },
        orderBy: { lotItemId: "asc" },
    },
} satisfies Prisma.MarketInclude;

type MarketWithRelations = Prisma.MarketGetPayload<{
    include: typeof marketInclude;
}>;

// Every response carries the derived contract lifecycle.
const withLifecycle = <T extends MarketWithRelations>(market: T) => ({
    ...market,
    lifecycle: computeLifecycle(market),
});

const sameDay = (a: Date, b: Date) =>
    startOfUtcDay(a).getTime() === startOfUtcDay(b).getTime();

export const MarketService = {
    async createMarket(data: CreateMarketDTO) {
        const market = await runSerializableTransaction(async (tx) => {
            // A Market requires a Lot with a Cahier de Charge.
            await assertLotHasSpecification(tx, data.lotId);

            return tx.market.create({
                data: {
                    ...toMarketUpdateData(data),

                    // Explicit required fields preserve Prisma's required types.
                    marketNumber: data.marketNumber,
                    providerId: data.providerId,
                    lotId: data.lotId,
                    date: toDate(data.date),
                    startDate: toDate(data.startDate),
                    endDate: toDate(data.endDate),
                },
                include: marketInclude,
            });
        });

        return withLifecycle(market);
    },

    async getMarketById(id: number) {
        const market = await prisma.market.findUnique({
            where: { id },
            include: marketDetailInclude,
        });
        if (!market) return null;

        return {
            ...withLifecycle(market),
            amounts: computeMarketAmounts(market.items),
        };
    },
    async setMarketItems(id: number, data: SetMarketItemsDTO) {
        return setMarketItems(id, data);
    },

    async getAllMarkets(query: MarketListQuery) {
        const {
            page,
            pageSize,
            search,
            providerId,
            lotId,
            status,
            sortBy,
            sortOrder,
        } = query;

        const where: Prisma.MarketWhereInput = {};

        if (search) {
            where.OR = [
                {
                    marketNumber: {
                        contains: search,
                        mode: "insensitive",
                    },
                },
                {
                    provider: {
                        name: {
                            contains: search,
                            mode: "insensitive",
                        },
                    },
                },
                {
                    lot: {
                        name: {
                            contains: search,
                            mode: "insensitive",
                        },
                    },
                },
            ];
        }

        if (providerId !== undefined) {
            where.providerId = providerId;
        }

        if (lotId !== undefined) {
            where.lotId = lotId;
        }

        if (status !== undefined) {
            where.status = status;
        }

        const orderBy: Prisma.MarketOrderByWithRelationInput[] = [
            { [sortBy]: sortOrder },
        ];

        // Resolve ties consistently so pagination has a stable order.
        if (sortBy !== "id") {
            orderBy.push({ id: "asc" });
        }

        const [data, total] = await prisma.$transaction(
            [
                prisma.market.findMany({
                    where,
                    orderBy,
                    skip: pageToSkip(page, pageSize),
                    take: pageSize,
                    include: marketInclude,
                }),
                prisma.market.count({ where }),
            ],
            { isolationLevel: "RepeatableRead" },
        );

        return paginate(
            data.map((market) => withLifecycle(market)),
            total,
            page,
            pageSize,
        );
    },

    async updateMarket(id: number, data: UpdateMarketDTO) {
        const market = await runSerializableTransaction(async (tx) => {
            const market = await tx.market.findUnique({
                where: { id },
                select: {
                    status: true,
                    providerId: true,
                    lotId: true,
                    startDate: true,
                    endDate: true,
                    _count: {
                        select: { invoices: true },
                    },
                },
            });

            if (!market) {
                throw notFoundError("Market");
            }

            if (market.status !== "PENDING") {
                throw conflictError(
                    "MARKET_NOT_EDITABLE",
                    "Only pending Markets can be edited",
                );
            }

            const providerChanged =
                data.providerId !== undefined &&
                data.providerId !== market.providerId;

            const lotChanged =
                data.lotId !== undefined && data.lotId !== market.lotId;

            if (market._count.invoices > 0 && (providerChanged || lotChanged)) {
                throw conflictError(
                    "MARKET_RELATION_LOCKED",
                    "Cannot change the Provider or Lot of a Market with invoices",
                );
            }

            // Moving the Market to another Lot must keep the Cahier de Charge rule.
            if (lotChanged && data.lotId !== undefined) {
                await assertLotHasSpecification(tx, data.lotId);
            }
            // The prices belong to the old lot's lines: clear them, the new lot needs its own.
            if (lotChanged) {
                await tx.marketItem.deleteMany({ where: { marketId: id } });
            }

            // The resulting period must be complete (both dates) and ordered.
            if (data.startDate !== undefined || data.endDate !== undefined) {
                const startDate =
                    data.startDate !== undefined
                        ? toDate(data.startDate)
                        : market.startDate;
                const endDate =
                    data.endDate !== undefined
                        ? toDate(data.endDate)
                        : market.endDate;

                if (!startDate || !endDate) {
                    throw lifecycleErrors.invalidPeriod();
                }

                assertValidPeriod(startDate, endDate);
            }

            return tx.market.update({
                where: { id },
                data: toMarketUpdateData(data),
                include: marketInclude,
            });
        });

        return withLifecycle(market);
    },

    async updateMarketStatus(id: number, data: UpdateMarketStatusDTO) {
        const market = await runSerializableTransaction(async (tx) => {
            const market = await tx.market.findUnique({
                where: { id },
                select: { status: true },
            });

            if (!market) {
                throw notFoundError("Market");
            }

            if (market.status !== "PENDING") {
                throw conflictError(
                    "INVALID_MARKET_TRANSITION",
                    "Only pending Markets can be approved or rejected",
                );
            }

            return tx.market.update({
                where: { id },
                data: {
                    status: data.status,
                },
                include: marketInclude,
            });
        });

        return withLifecycle(market);
    },

    /**
     * Renewal: same Market, same provider, later end date. The previous and
     * new end dates are kept in MarketRenewal; invoices are not touched.
     */
    async renewMarket(id: number, data: RenewMarketDTO, today = new Date()) {
        await runSerializableTransaction(async (tx) => {
            const market = await tx.market.findUnique({
                where: { id },
                select: {
                    status: true,
                    startDate: true,
                    endDate: true,
                    successor: { select: { id: true } },
                    _count: { select: { renewals: true } },
                },
            });

            if (!market) {
                throw notFoundError("Market");
            }

            assertCanRenew(market, today);

            // assertCanRenew guarantees an end date.
            const previousEndDate = market.endDate as Date;

            // Guards against double submission and concurrent renewals.
            if (!sameDay(toDate(data.currentEndDate), previousEndDate)) {
                throw lifecycleErrors.changed();
            }

            const newEndDate =
                data.newEndDate !== undefined
                    ? toDate(data.newEndDate)
                    : addMonths(
                          previousEndDate,
                          data.extensionMonths as number,
                      );

            if (newEndDate.getTime() <= previousEndDate.getTime()) {
                throw lifecycleErrors.invalidRenewalEnd();
            }

            await tx.marketRenewal.create({
                data: {
                    marketId: id,
                    previousEndDate,
                    newEndDate,
                    extensionMonths:
                        data.newEndDate !== undefined
                            ? null
                            : (data.extensionMonths ?? null),
                    reference: data.reference ?? null,
                    decisionDate: data.decisionDate
                        ? toDate(data.decisionDate)
                        : null,
                },
            });

            await tx.market.update({
                where: { id },
                data: { endDate: newEndDate },
            });
        });

        return MarketService.getMarketById(id);
    },

    /**
     * Replacement: a new, separate Market with another provider on the same
     * lot, linked to the old one. The old Market is never modified.
     */
    async replaceMarket(id: number, data: ReplaceMarketDTO) {
        const replacement = await runSerializableTransaction(async (tx) => {
            const previous = await tx.market.findUnique({
                where: { id },
                select: {
                    status: true,
                    providerId: true,
                    lotId: true,
                    startDate: true,
                    endDate: true,
                    successor: { select: { id: true } },
                    _count: { select: { renewals: true } },
                },
            });

            if (!previous) {
                throw notFoundError("Market");
            }

            assertCanReplace(previous);

            if (data.providerId === previous.providerId) {
                throw lifecycleErrors.sameProvider();
            }

            // The new deal is on the same lot, so the Cahier de Charge rule applies.
            await assertLotHasSpecification(tx, previous.lotId);

            return tx.market.create({
                data: {
                    ...toMarketUpdateData(data),
                    marketNumber: data.marketNumber,
                    providerId: data.providerId,
                    lotId: previous.lotId,
                    date: toDate(data.date),
                    startDate: toDate(data.startDate),
                    endDate: toDate(data.endDate),
                    predecessorMarketId: id,
                },
                include: marketInclude,
            });
        });

        return withLifecycle(replacement);
    },

    // Records the contract period of a Market created before periods existed. Allowed once.
    async setContractPeriod(id: number, data: ContractPeriodDTO) {
        const market = await runSerializableTransaction(async (tx) => {
            const market = await tx.market.findUnique({
                where: { id },
                select: { startDate: true, endDate: true },
            });

            if (!market) {
                throw notFoundError("Market");
            }

            if (market.startDate || market.endDate) {
                throw lifecycleErrors.periodAlreadySet();
            }

            const startDate = toDate(data.startDate);
            const endDate = toDate(data.endDate);
            assertValidPeriod(startDate, endDate);

            return tx.market.update({
                where: { id },
                data: { startDate, endDate },
                include: marketInclude,
            });
        });

        return withLifecycle(market);
    },

    async deleteMarket(id: number) {
        return runSerializableTransaction(async (tx) => {
            const market = await tx.market.findUnique({
                where: { id },
                select: {
                    status: true,
                    _count: {
                        select: { invoices: true },
                    },
                },
            });

            if (!market) {
                throw notFoundError("Market");
            }

            if (market.status !== "PENDING") {
                throw conflictError(
                    "MARKET_NOT_DELETABLE",
                    "Only pending Markets can be deleted",
                );
            }

            if (market._count.invoices > 0) {
                throw resourceInUseError("Market");
            }

            return tx.market.delete({
                where: { id },
            });
        });
    },
};
