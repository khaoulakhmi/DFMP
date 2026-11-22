import { CreateLotDTO, UpdateLotDTO } from './lot.types';
import prisma from '../../config/prisma';
import {
    invalidReferenceError,
    notFoundError,
} from "../../utils/AppError";
import { runSerializableTransaction } from "../../utils/transaction";
import { assertLotsHaveNoMarkets } from "../market/market.rules";
import type { Prisma } from "../../generated/prisma/client";
import type { LotListQuery } from "./lot.validation";
import { pageToSkip, paginate } from "../../utils/pagination";

export const LotService = {
    createLot: async (lotData: CreateLotDTO) => {
        return await prisma.lot.create({
            data: {
                name: lotData.name,
                designationId: lotData.designationId,
                specificationsId: lotData.specificationsId ?? null,
                products: lotData.productIds ? {
                    connect: lotData.productIds.map(id => ({ id }))
                } : undefined
            }
        });
    },

    updateLot: async (lotId: number, lotData: UpdateLotDTO) => {
        return runSerializableTransaction(async tx => {
            // First check the record being updated.
            const lot = await tx.lot.findUnique({
                where: { id: lotId },
                select: { id: true, specificationsId: true },
            });

            if (!lot) {
                throw notFoundError("Lot");
            }

            // Removing the Cahier de Charge would leave this Lot's Markets without one.
            // Re-sending null for a Lot that has none is a no-op and stays allowed.
            if (lotData.specificationsId === null && lot.specificationsId !== null) {
                await assertLotsHaveNoMarkets(tx, [lotId]);
            }

            // Check a new designation, if supplied.
            if (lotData.designationId !== undefined) {
                const designation = await tx.designation.findUnique({
                    where: { id: lotData.designationId },
                    select: { id: true },
                });

                if (!designation) {
                    throw invalidReferenceError();
                }
            }

            // null means disconnect; only check an actual ID.
            if (
                lotData.specificationsId !== undefined &&
                lotData.specificationsId !== null
            ) {
                const specification = await tx.specifications.findUnique({
                    where: { id: lotData.specificationsId },
                    select: { id: true },
                });

                if (!specification) {
                    throw invalidReferenceError();
                }
            }

            // Every supplied product must exist.
            if (lotData.productIds !== undefined) {
                const ids = [...new Set(lotData.productIds)];

                const count = await tx.product.count({
                    where: { id: { in: ids } },
                });

                if (count !== ids.length) {
                    throw invalidReferenceError();
                }
            }

            return tx.lot.update({
                where: { id: lotId },
                data: {
                    name: lotData.name,
                    designationId: lotData.designationId,
                    specificationsId: lotData.specificationsId,
                    products: lotData.productIds !== undefined
                        ? {
                            set: lotData.productIds.map(id => ({ id })),
                        }
                        : undefined,
                },
            });
        });
    },

    deleteLot: async (lotId: number) => {
        // Logic to delete a lot
        return await prisma.lot.delete({ where: { id: lotId } });
    },

    getLotById: async (lotId: number) => {
        // Logic to get a lot by ID
        return await prisma.lot.findUnique({
            where: { id: lotId },
            include: {
                designation: true,
                products: true,
                specifications: {
                    include: {
                        tendering: true,
                    },
                },
            },
        });
    },

    getAllLots: async (query: LotListQuery) => {
        const {
            page,
            pageSize,
            search,
            designationId,
            specificationsId,
            hasSpecification,
            sortBy,
            sortOrder,
        } = query;

        const where: Prisma.LotWhereInput = {};

        if (search) {
            where.name = {
                contains: search,
                mode: "insensitive",
            };
        }

        if (designationId !== undefined) {
            where.designationId = designationId;
        }

        if (specificationsId !== undefined) {
            where.specificationsId = specificationsId;
        }

        if (hasSpecification !== undefined) {
            where.specificationsId = hasSpecification ? { not: null } : null;
        }

        const orderBy: Prisma.LotOrderByWithRelationInput[] = [
            { [sortBy]: sortOrder },
            { id: "asc" },
        ];

        const [data, total] = await prisma.$transaction(
            [
                prisma.lot.findMany({
                    where,
                    orderBy,
                    skip: pageToSkip(page, pageSize),
                    take: pageSize,
                    // Lists only need counts and summaries; the detail
                    // endpoint returns the full product list.
                    include: {
                        designation: true,
                        specifications: {
                            include: {
                                tendering: true,
                            },
                        },
                        _count: { select: { products: true } },
                    },
                }),
                prisma.lot.count({ where }),
            ],
            { isolationLevel: "RepeatableRead" },
        );

        return paginate(data, total, page, pageSize);
    },
}
