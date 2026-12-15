import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware";
import {
    canManageProcurement,
    canReadProcurement,
} from "../../middlewares/permissions";
import { validate } from "../../middlewares/validate.middleware";
import { SpecificationController } from "./specification.controller";
import {
    createSpecificationSchema,
    getSpecificationsSchema,
    specificationIdSchema,
    updateSpecificationSchema,
    updateSpecificationStatusSchema,
    publishSpecificationSchema
} from "./specification.validation";

const SpecificationRouter = Router();

SpecificationRouter.post(
    "/",
    authenticate,
    canManageProcurement,
    validate(createSpecificationSchema),
    SpecificationController.createSpecification,
);
SpecificationRouter.get(
    "/:id",
    authenticate,
    canReadProcurement,
    validate(specificationIdSchema),
    SpecificationController.getSpecificationById,
);
SpecificationRouter.put(
    "/:id",
    authenticate,
    canManageProcurement,
    validate(updateSpecificationSchema),
    SpecificationController.updateSpecification,
);
SpecificationRouter.delete(
    "/:id",
    authenticate,
    canManageProcurement,
    validate(specificationIdSchema),
    SpecificationController.deleteSpecification,
);
SpecificationRouter.get(
    "/",
    authenticate,
    canReadProcurement,
    validate(getSpecificationsSchema),
    SpecificationController.getAllSpecifications,
);

// Publish in the newspapers (a new round each time). DRAFT → PUBLISHED.
SpecificationRouter.post(
    "/:id/publications",
    authenticate,
    canManageProcurement,
    validate(publishSpecificationSchema),
    SpecificationController.publishSpecification,
);

// PUBLISHED → VALIDATED → ATTRIBUTED.
SpecificationRouter.patch(
    "/:id/status",
    authenticate,
    canManageProcurement,
    validate(updateSpecificationStatusSchema),
    SpecificationController.updateSpecificationStatus,
);

export default SpecificationRouter;
