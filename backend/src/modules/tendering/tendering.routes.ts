import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware";
import { canManageProcurement, canReadProcurement } from "../../middlewares/permissions";
import { validate } from "../../middlewares/validate.middleware";
import { TenderingController } from "./tendering.controller";
import {
    createTenderingSchema,
    updateTenderingSchema,
    tenderingIdSchema,
    tenderingBySpecificationSchema,
} from "./tendering.validation";

const tenderingRouter = Router();

const canReadTendering = canReadProcurement;

const canWriteTendering = canManageProcurement;

// Every route below requires authentication.
tenderingRouter.use(authenticate);

tenderingRouter.post(
    "/",
    canWriteTendering,
    validate(createTenderingSchema),
    TenderingController.createTendering,
);

tenderingRouter.get(
    "/by-specification/:specificationsId",
    canReadTendering,
    validate(tenderingBySpecificationSchema),
    TenderingController.getTenderingBySpecificationId,
);

tenderingRouter.get(
    "/:id",
    canReadTendering,
    validate(tenderingIdSchema),
    TenderingController.getTenderingById,
);

tenderingRouter.patch(
    "/:id",
    canWriteTendering,
    validate(updateTenderingSchema),
    TenderingController.updateTendering,
);

export default tenderingRouter;