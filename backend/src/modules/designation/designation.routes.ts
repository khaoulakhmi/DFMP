import { Router } from "express";
import { DesignationController } from "./designation.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { canManageProcurement, canReadProcurement } from "../../middlewares/permissions";
import { validate } from "../../middlewares/validate.middleware";
import { createDesignationSchema, designationIdSchema, getDesignationsSchema, updateDesignationSchema } from "./designation.validation";


const designationRouter = Router();

designationRouter.get("/", authenticate, canReadProcurement, validate(getDesignationsSchema), DesignationController.getAllDesignations);
designationRouter.get("/:id", authenticate, canReadProcurement, validate(designationIdSchema), DesignationController.getDesignationById);
designationRouter.post("/", authenticate, canManageProcurement, validate(createDesignationSchema), DesignationController.createDesignation);
designationRouter.put("/:id", authenticate, canManageProcurement, validate(updateDesignationSchema), DesignationController.updateDesignation);
designationRouter.delete("/:id", authenticate, canManageProcurement, validate(designationIdSchema), DesignationController.deleteDesignation);

export default designationRouter;