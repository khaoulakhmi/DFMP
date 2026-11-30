import { Router } from "express";
import { LotController } from "./lot.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { canManageProcurement, canReadProcurement } from "../../middlewares/permissions";
import { validate } from "../../middlewares/validate.middleware";
import { createLotSchema, getLotsSchema, lotIdSchema, updateLotSchema } from "./lot.validation";


const LotRouter = Router();


LotRouter.post(
    '/',
    authenticate,
    canManageProcurement,
    validate(createLotSchema),
    LotController.createLot,
);
LotRouter.put(
    '/:id',
    authenticate,
    canManageProcurement,
    validate(updateLotSchema),
    LotController.updateLot,
);
LotRouter.delete(
    '/:id',
    authenticate,
    canManageProcurement,
    validate(lotIdSchema),
    LotController.deleteLot,
);
LotRouter.get(
    '/:id',
    authenticate,
    canReadProcurement,
    validate(lotIdSchema),
    LotController.getLotById,
);
LotRouter.get(
    '/',
    authenticate,
    canReadProcurement,
    validate(getLotsSchema),
    LotController.getAllLots,
);

export default LotRouter;
