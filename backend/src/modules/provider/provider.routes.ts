import { Router } from "express";
import { ProviderController } from "./provider.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { canManageProcurement, canReadProcurement } from "../../middlewares/permissions";
import { validate } from "../../middlewares/validate.middleware";
import { createProviderSchema, getProvidersSchema, providerIdSchema, updateProviderSchema } from "./provider.validation";



const providerRouter = Router();

providerRouter.get("/", authenticate, canReadProcurement, validate(getProvidersSchema), ProviderController.getAllProviders);
providerRouter.get("/:id", authenticate, canReadProcurement, validate(providerIdSchema), ProviderController.getProviderById);
providerRouter.post("/", authenticate, canManageProcurement, validate(createProviderSchema), ProviderController.createProvider);
providerRouter.put("/:id", authenticate, canManageProcurement, validate(updateProviderSchema), ProviderController.updateProvider);
providerRouter.delete("/:id", authenticate, canManageProcurement, validate(providerIdSchema), ProviderController.deleteProvider);

export default providerRouter;