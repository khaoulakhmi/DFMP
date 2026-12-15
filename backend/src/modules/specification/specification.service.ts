import prisma from "../../config/prisma";
import type {
    CreateSpecificationDTO,
    UpdateSpecificationDTO,
} from "./specification.types";
import type { TenderingFieldsDTO } from "../tendering/tendering.types";
import { runSerializableTransaction } from "../../utils/transaction";
import { assertLotsHaveNoMarkets } from "../market/market.rules";
import type { Prisma } from "../../generated/prisma/client";
import { pageToSkip, paginate } from "../../utils/pagination";
import { toTenderingData } from "../tendering/tendering.data";
import {
    conflictError,
    invalidReferenceError,
    notFoundError,
} from "../../utils/AppError";
import type {
    PublishSpecificationDTO,
    SpecificationListQuery,
    UpdateSpecificationStatusDTO,
} from "./specification.validation";
import {
    assertCanMoveTo,
    editsContent,
    isLocked,
    lockedError,
} from "./specification.workflow";

const toDate = (value?: string | Date | null) => {
    if (!value) return null;
    return value instanceof Date ? value : new Date(value);
};

const tenderingData = (tendering?: TenderingFieldsDTO) => {
    if (tendering === undefined) return undefined;

    return toTenderingData(tendering);
};

const include = {
    designation: true,
    lots: {
        include: {
            designation: true,
            _count: { select: { items: true } },
        },
    },
    tendering: true,
    publications: { orderBy: { round: "desc" as const } },
};

export const SpecificationService = {
    createSpecification: async (data: CreateSpecificationDTO) => {
        return prisma.specifications.create({
            data: {
                type: data.type,
                designationId: data.designationId,
                minAmount: data.minAmount,
                maxAmount: data.maxAmount,
                year: data.year,
                depositDateCM: toDate(data.depositDateCM),
                sessionDate: toDate(data.sessionDate),
                visaDate: toDate(data.visaDate),
                visaNumber: data.visaNumber ?? null,
                lots: data.lotIds?.length
                    ? {
                          connect: data.lotIds.map((id) => ({ id })),
                      }
                    : undefined,
                tendering: data.tendering
                    ? {
                          create: tenderingData(data.tendering),
                      }
                    : undefined,
            },
            include,
        });
    },

    getAllSpecifications: async (query: SpecificationListQuery) => {
        const {
            page,
            pageSize,
            search,
            designationId,
            year,
            type,
            hasTendering,
            sortBy,
            sortOrder,
        } = query;

        const where: Prisma.SpecificationsWhereInput = {};

        if (search) {
            where.OR = [
                { type: { contains: search, mode: "insensitive" } },
                { visaNumber: { contains: search, mode: "insensitive" } },
                {
                    designation: {
                        name: { contains: search, mode: "insensitive" },
                    },
                },
            ];
        }

        if (designationId !== undefined) {
            where.designationId = designationId;
        }

        if (year !== undefined) {
            where.year = year;
        }

        if (type !== undefined) {
            where.type = type;
        }

        if (hasTendering !== undefined) {
            where.tendering = hasTendering ? { isNot: null } : { is: null };
        }

        const orderBy: Prisma.SpecificationsOrderByWithRelationInput[] =
            sortBy === "id"
                ? [{ id: sortOrder }]
                : [{ [sortBy]: sortOrder }, { id: "asc" }];

        const [data, total] = await prisma.$transaction(
            [
                prisma.specifications.findMany({
                    where,
                    orderBy,
                    skip: pageToSkip(page, pageSize),
                    take: pageSize,
                    // The list shows counts; the detail endpoint returns lots.
                    include: {
                        designation: true,
                        tendering: true,
                        _count: { select: { lots: true } },
                    },
                }),
                prisma.specifications.count({ where }),
            ],
            { isolationLevel: "RepeatableRead" },
        );

        return paginate(data, total, page, pageSize);
    },

    getSpecificationById: async (id: number) => {
        return prisma.specifications.findUnique({
            where: { id },
            include,
        });
    },

    updateSpecification: async (id: number, data: UpdateSpecificationDTO) => {
        return runSerializableTransaction(async (tx) => {
            const specification = await tx.specifications.findUnique({
                where: { id },
                select: { id: true, status: true },
            });

            if (!specification) {
                throw notFoundError("Specification");
            }
            const contentChanged = editsContent(data);

            if (contentChanged && isLocked(specification.status)) {
                throw lockedError();
            }

            if (data.designationId !== undefined) {
                const designation = await tx.designation.findUnique({
                    where: { id: data.designationId },
                    select: { id: true },
                });

                if (!designation) {
                    throw invalidReferenceError();
                }
            }

            if (data.lotIds !== undefined) {
                const ids = [...new Set(data.lotIds)];

                const count = await tx.lot.count({
                    where: { id: { in: ids } },
                });

                if (count !== ids.length) {
                    throw invalidReferenceError();
                }

                // `set` detaches every Lot left out of the list; none of them may have Markets.
                const detached = await tx.lot.findMany({
                    where: { specificationsId: id, id: { notIn: ids } },
                    select: { id: true },
                });

                await assertLotsHaveNoMarkets(
                    tx,
                    detached.map((lot) => lot.id),
                );
            }

            const tendering = tenderingData(data.tendering);

            return tx.specifications.update({
                where: { id },
                data: {
                    type: data.type,
                    designationId: data.designationId,
                    minAmount: data.minAmount,
                    maxAmount: data.maxAmount,
                    year: data.year,
                    // Editing a published cahier means it must be published again.
                    status:
                        contentChanged && specification.status === "PUBLISHED"
                            ? "DRAFT"
                            : undefined,
                    depositDateCM:
                        data.depositDateCM === undefined
                            ? undefined
                            : toDate(data.depositDateCM),
                    sessionDate:
                        data.sessionDate === undefined
                            ? undefined
                            : toDate(data.sessionDate),
                    visaDate:
                        data.visaDate === undefined
                            ? undefined
                            : toDate(data.visaDate),
                    visaNumber: data.visaNumber,

                    lots:
                        data.lotIds !== undefined
                            ? {
                                  set: data.lotIds.map((lotId) => ({
                                      id: lotId,
                                  })),
                              }
                            : undefined,

                    tendering: tendering
                        ? {
                              upsert: {
                                  create: tendering,
                                  update: tendering,
                              },
                          }
                        : undefined,
                },
                include,
            });
        });
    },

    deleteSpecification: async (id: number) => {
        return runSerializableTransaction(async (tx) => {
            const specification = await tx.specifications.findUnique({
                where: { id },
                select: { status: true },
            });
            if (!specification) throw notFoundError("Specification");
            if (isLocked(specification.status)) throw lockedError();

            return tx.specifications.delete({ where: { id } });
        });
    },

    // Publish (or republish after an edit): a new round, the cahier becomes PUBLISHED.
    publishSpecification: async (id: number, data: PublishSpecificationDTO) => {
        return runSerializableTransaction(async (tx) => {
            const specification = await tx.specifications.findUnique({
                where: { id },
                select: { status: true },
            });
            if (!specification) throw notFoundError("Specification");
            if (specification.status !== "DRAFT") {
                throw conflictError(
                    "INVALID_SPECIFICATION_TRANSITION",
                    "Only a draft cahier des charges can be published",
                );
            }

            const round =
                (await tx.specificationPublication.count({
                    where: { specificationsId: id },
                })) + 1;

            await tx.specificationPublication.create({
                data: {
                    specificationsId: id,
                    round,
                    arabicJournal: data.arabicJournal ?? null,
                    arabicDate: toDate(data.arabicDate),
                    frenchJournal: data.frenchJournal ?? null,
                    frenchDate: toDate(data.frenchDate),
                    arabicOnlineJournal: data.arabicOnlineJournal ?? null,
                    frenchOnlineJournal: data.frenchOnlineJournal ?? null,
                },
            });

            return tx.specifications.update({
                where: { id },
                data: { status: "PUBLISHED" },
                include,
            });
        });
    },

    // Validate (offers evaluated) or attribute (provider accepted).
    updateSpecificationStatus: async (
        id: number,
        data: UpdateSpecificationStatusDTO,
    ) => {
        return runSerializableTransaction(async (tx) => {
            const specification = await tx.specifications.findUnique({
                where: { id },
                select: { status: true },
            });
            if (!specification) throw notFoundError("Specification");

            assertCanMoveTo(specification.status, data.status);

            return tx.specifications.update({
                where: { id },
                data: { status: data.status },
                include,
            });
        });
    },
};
