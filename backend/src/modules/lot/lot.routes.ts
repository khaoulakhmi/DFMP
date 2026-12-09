import { Router } from "express";
import { LotController } from "./lot.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import {
  canManageProcurement,
  canReadProcurement,
} from "../../middlewares/permissions";
import { validate } from "../../middlewares/validate.middleware";
import {
  addLotItemSchema,
  createLotSchema,
  getLotsSchema,
  lotIdSchema,
  lotItemIdSchema,
  updateLotItemSchema,
  updateLotSchema,
} from "./lot.validation";

const LotRouter = Router();

LotRouter.post(
  "/",
  authenticate,
  canManageProcurement,
  validate(createLotSchema),
  LotController.createLot,
);
LotRouter.put(
  "/:id",
  authenticate,
  canManageProcurement,
  validate(updateLotSchema),
  LotController.updateLot,
);
LotRouter.delete(
  "/:id",
  authenticate,
  canManageProcurement,
  validate(lotIdSchema),
  LotController.deleteLot,
);
LotRouter.get(
  "/:id",
  authenticate,
  canReadProcurement,
  validate(lotIdSchema),
  LotController.getLotById,
);
LotRouter.get(
  "/",
  authenticate,
  canReadProcurement,
  validate(getLotsSchema),
  LotController.getAllLots,
);

LotRouter.post(
  "/:id/items",
  authenticate,
  canManageProcurement,
  validate(addLotItemSchema),
  LotController.addItem,
);
LotRouter.put(
  "/:id/items/:itemId",
  authenticate,
  canManageProcurement,
  validate(updateLotItemSchema),
  LotController.updateItem,
);
LotRouter.delete(
  "/:id/items/:itemId",
  authenticate,
  canManageProcurement,
  validate(lotItemIdSchema),
  LotController.removeItem,
);

export default LotRouter;
