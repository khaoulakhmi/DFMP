import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware";
import { canReadProcurement } from "../../middlewares/permissions";
import { validate } from "../../middlewares/validate.middleware";
import { DashboardController } from "./dashboard.controller";
import { getDashboardSummarySchema } from "./dashboard.validation";

const dashboardRouter = Router();

// Global counts across every module, readable by every role.
dashboardRouter.get(
    "/summary",
    authenticate,
    canReadProcurement,
    validate(getDashboardSummarySchema),
    DashboardController.getSummary,
);

export default dashboardRouter;
