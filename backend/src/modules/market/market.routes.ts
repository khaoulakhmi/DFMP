import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware";
import { canManageProcurement, canReadProcurement } from "../../middlewares/permissions";
import { validate } from "../../middlewares/validate.middleware";
import { MarketController } from "./market.controller";
import {
    contractPeriodSchema,
    createMarketSchema,
    getMarketsSchema,
    marketIdSchema,
    renewMarketSchema,
    replaceMarketSchema,
    setMarketItemsSchema,
    updateMarketSchema,
    updateMarketStatusSchema,
} from "./market.validation";

const marketRouter = Router();

const canReadMarkets = canReadProcurement;

const canManageMarkets = canManageProcurement;

marketRouter.use(authenticate);

marketRouter.get(
    "/",
    canReadMarkets,
    validate(getMarketsSchema),
    MarketController.getAllMarkets,
);

marketRouter.get(
    "/:id",
    canReadMarkets,
    validate(marketIdSchema),
    MarketController.getMarketById,
);

marketRouter.post(
    "/",
    canManageMarkets,
    validate(createMarketSchema),
    MarketController.createMarket,
);

// Same provider, later end date; recorded in the renewal history.
marketRouter.post(
    "/:id/renewals",
    canManageMarkets,
    validate(renewMarketSchema),
    MarketController.renewMarket,
);

// New Market with another provider, linked to this one.
marketRouter.post(
    "/:id/replacement",
    canManageMarkets,
    validate(replaceMarketSchema),
    MarketController.replaceMarket,
);

// One-time entry of the contract period for Markets created without one.
marketRouter.put(
    "/:id/contract-period",
    canManageMarkets,
    validate(contractPeriodSchema),
    MarketController.setContractPeriod,
);

marketRouter.patch(
    "/:id/status",
    canManageMarkets,
    validate(updateMarketStatusSchema),
    MarketController.updateMarketStatus,
);

marketRouter.patch(
    "/:id",
    canManageMarkets,
    validate(updateMarketSchema),
    MarketController.updateMarket,
);

marketRouter.delete(
    "/:id",
    canManageMarkets,
    validate(marketIdSchema),
    MarketController.deleteMarket,
);
// The market's price list (BPU): replaced as a whole, only while pending.
marketRouter.put(
    "/:id/items",
    canManageMarkets,
    validate(setMarketItemsSchema),
    MarketController.setMarketItems,
);
export default marketRouter; 