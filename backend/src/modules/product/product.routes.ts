import { Router } from "express";
import { ProductController } from "./product.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { canManageProcurement, canReadProcurement } from "../../middlewares/permissions";
import { validate } from "../../middlewares/validate.middleware";
import { createProductSchema, getProductsSchema, productIdSchema, updateProductSchema } from "./product.validation";

export const ProductRouter = Router();


ProductRouter.post("/", authenticate, canManageProcurement, validate(createProductSchema), ProductController.createProduct);
ProductRouter.get("/:id", authenticate, canReadProcurement, validate(productIdSchema), ProductController.getProductById);
ProductRouter.put("/:id", authenticate, canManageProcurement, validate(updateProductSchema), ProductController.updateProduct);
ProductRouter.delete("/:id", authenticate, canManageProcurement, validate(productIdSchema), ProductController.deleteProduct);
ProductRouter.get("/", authenticate, canReadProcurement, validate(getProductsSchema), ProductController.listProducts);