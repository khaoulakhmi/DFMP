import { NextFunction, Request, Response } from "express";
import { LotService } from "./lot.service";
import { notFoundError } from "../../utils/AppError";
import { parseIntIdParam } from "../../utils/id";
import { createPrismaErrorMapper } from "../../utils/prismaError";
import type { LotListQuery } from "./lot.validation";
import { LotItemService } from "./lotItem.service";

const mapPrismaError = createPrismaErrorMapper("Lot");
const mapLotItemError = createPrismaErrorMapper("Lot item");

export const LotController = {
  createLot: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const newLot = await LotService.createLot(req.body);
      res.status(201).json(newLot);
    } catch (error) {
      next(mapPrismaError(error, "create"));
    }
  },

  updateLot: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseIntIdParam(req.params.id);
      const updatedLot = await LotService.updateLot(id, req.body);
      res.status(200).json(updatedLot);
    } catch (error) {
      next(mapPrismaError(error, "update"));
    }
  },

  deleteLot: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseIntIdParam(req.params.id);
      await LotService.deleteLot(id);
      res.status(204).send();
    } catch (error) {
      next(mapPrismaError(error, "delete"));
    }
  },

  getLotById: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseIntIdParam(req.params.id);
      const lot = await LotService.getLotById(id);
      if (!lot) {
        return next(notFoundError("Lot"));
      }
      res.status(200).json(lot);
    } catch (error) {
      next(error);
    }
  },

  getAllLots: async (
    req: Request,
    res: Response<unknown, { validatedQuery: LotListQuery }>,
    next: NextFunction,
  ) => {
    try {
      const result = await LotService.getAllLots(res.locals.validatedQuery);

      res.status(200).json(result);
    } catch (error: unknown) {
      next(error);
    }
  },

  addItem: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const lotId = parseIntIdParam(req.params.id);
      const item = await LotItemService.addItem(lotId, req.body);
      res.status(201).json(item);
    } catch (error) {
      next(mapLotItemError(error, "create"));
    }
  },

  updateItem: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const lotId = parseIntIdParam(req.params.id);
      const itemId = parseIntIdParam(req.params.itemId);
      const item = await LotItemService.updateItem(lotId, itemId, req.body);
      res.status(200).json(item);
    } catch (error) {
      next(mapLotItemError(error, "update"));
    }
  },

  removeItem: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const lotId = parseIntIdParam(req.params.id);
      const itemId = parseIntIdParam(req.params.itemId);
      await LotItemService.removeItem(lotId, itemId);
      res.status(204).send();
    } catch (error) {
      next(mapLotItemError(error, "delete"));
    }
  },
};
