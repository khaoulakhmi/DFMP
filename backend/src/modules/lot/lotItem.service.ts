import prisma from "../../config/prisma";
import { AppError, invalidReferenceError, notFoundError } from "../../utils/AppError";
import { runSerializableTransaction } from "../../utils/transaction";
import type { AddLotItemDTO, UpdateLotItemDTO } from "./lot.validation";

const invalidQuantityRange = () => new AppError({
    statusCode: 400,
    code: "INVALID_QUANTITY_RANGE",
    message: "Minimum quantity cannot exceed maximum quantity",
});

export const LotItemService = {
    addItem: async (lotId: number, data: AddLotItemDTO) => {
        return runSerializableTransaction(async tx => {
            const lot = await tx.lot.findUnique({ where: { id: lotId }, select: { id: true } });
            if (!lot) throw notFoundError("Lot");

            const product = await tx.product.findUnique({
                where: { id: data.productId },
                select: { id: true },
            });
            if (!product) throw invalidReferenceError();

            return tx.lotItem.create({
                data: {
                    lotId,
                    productId: data.productId,
                    quantityMin: data.quantityMin,
                    quantityMax: data.quantityMax,
                    evaluationPrice: data.evaluationPrice ?? null,
                },
                include: { product: true },
            });
        });
    },

    updateItem: async (lotId: number, itemId: number, data: UpdateLotItemDTO) => {
        return runSerializableTransaction(async tx => {
            // The line must belong to THIS lot, not just exist.
            const item = await tx.lotItem.findFirst({
                where: { id: itemId, lotId },
                select: { quantityMin: true, quantityMax: true },
            });
            if (!item) throw notFoundError("Lot item");

            // Compare the values the line will have after the update.
            const min = data.quantityMin ?? item.quantityMin;
            const max = data.quantityMax ?? item.quantityMax;
            if (min > max) throw invalidQuantityRange();

            return tx.lotItem.update({
                where: { id: itemId },
                data,
                include: { product: true },
            });
        });
    },

    removeItem: async (lotId: number, itemId: number) => {
        const { count } = await prisma.lotItem.deleteMany({ where: { id: itemId, lotId } });
        if (count === 0) throw notFoundError("Lot item");
    },
};