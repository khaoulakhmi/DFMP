import type { LotItem } from "./lot.types"

export type MarketStatus = "PENDING" | "APPROVED" | "REJECTED";

// Contract lifecycle, derived by the backend (independent of the approval status).
export type MarketLifecycleStatus =
  | "PENDING_APPROVAL"
  | "REJECTED"
  | "REPLACED"
  | "PERIOD_NOT_SET"
  | "UPCOMING"
  | "ACTIVE"
  | "EXPIRING"
  | "EXPIRED";

export type MarketLifecycle = {
  status: MarketLifecycleStatus;
  renewalCount: number;
  // Days from today to the end date (0 on the last day, negative once expired).
  daysRemaining: number | null;
  canRenew: boolean;
  canReplace: boolean;
  canSetContractPeriod: boolean;
};

type ProviderSummary = {
  id: string;
  name: string;
  company: string;
};

// Predecessor or replacement of a market.
export type LinkedMarket = {
  id: number;
  marketNumber: string;
  status: MarketStatus;
  startDate: string | null;
  endDate: string | null;
  provider: ProviderSummary;
};

export type MarketRenewal = {
  id: number;
  marketId: number;
  previousEndDate: string;
  newEndDate: string;
  // Null when a new end date was entered instead of a number of months.
  extensionMonths: number | null;
  reference: string | null;
  decisionDate: string | null;
  createdAt: string;
};

// The winning provider's unit price (HT) for one line of the lot.
export type MarketItem = {
  id: number;
  marketId: number;
  lotItemId: number;
  unitPrice: string; // Prisma Decimal, sent as a string
  lotItem: LotItem;
};

// Calculated by the backend from the prices and the lot's quantities.
export type MarketAmounts = {
  minHT: string;
  maxHT: string;
  minTTC: string;
  maxTTC: string;
};

export type SetMarketItemsDTO = {
  items: { lotItemId: number; unitPrice: number }[];
};

export type Market = {
  id: number;
  marketNumber: string;
  providerId: string;
  lotId: number;
  date: string;

  depositDate: string | null;
  visaNumberCM: string | null;
  visaDateCM: string | null;
  visaNumberCF: string | null;
  visaDateCF: string | null;

  // Null only for markets created before contract periods existed.
  startDate: string | null;
  endDate: string | null;
  predecessorMarketId: number | null;

  status: MarketStatus;
  createdAt: string;
  updatedAt: string;

  provider: ProviderSummary;

      lot: {
        id: number
        name: string
        // Only on the detail endpoint.
        _count?: { items: number }
    }

  predecessor: LinkedMarket | null;
  successor: LinkedMarket | null;
  // Only on the detail endpoint, newest first.
  renewals?: MarketRenewal[];
    // Only on the detail endpoint.
    items?: MarketItem[]
    amounts?: MarketAmounts
  _count: {
    invoices: number;
    renewals: number;
  };

  lifecycle: MarketLifecycle;
};

export type CreateMarketDTO = {
  marketNumber: string;
  providerId: string;
  lotId: number;
  date: string;
  startDate: string;
  endDate: string;

  depositDate?: string | null;
  visaNumberCM?: string | null;
  visaDateCM?: string | null;
  visaNumberCF?: string | null;
  visaDateCF?: string | null;
};

export type UpdateMarketDTO = Partial<CreateMarketDTO>;

export type UpdateMarketStatusDTO = {
  status: Exclude<MarketStatus, "PENDING">;
};

// A replacement inherits the lot of the market it replaces.
export type ReplaceMarketDTO = Omit<CreateMarketDTO, "lotId">;

// Exactly one of `extensionMonths` / `newEndDate`.
export type RenewMarketDTO = {
  currentEndDate: string;
  reference?: string | null;
  decisionDate?: string | null;
} & (
  | { extensionMonths: number; newEndDate?: never }
  | { newEndDate: string; extensionMonths?: never }
);

export type ContractPeriodDTO = {
  startDate: string;
  endDate: string;
};
