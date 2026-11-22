export type CreateMarketDTO = {
    marketNumber: string;
    providerId: string;
    lotId: number;
    date: string | Date;
    startDate: string | Date;
    endDate: string | Date;

    depositDate?: string | Date | null;
    visaNumberCM?: string | null;
    visaDateCM?: string | Date | null;
    visaNumberCF?: string | null;
    visaDateCF?: string | Date | null;
};

export type UpdateMarketDTO = Partial<CreateMarketDTO>;

export type UpdateMarketStatusDTO = {
    status: "APPROVED" | "REJECTED";
};

// A replacement inherits the lot of the Market it replaces.
export type ReplaceMarketDTO = Omit<CreateMarketDTO, "lotId">;

export type RenewMarketDTO = {
    currentEndDate: string | Date;
    extensionMonths?: number;
    newEndDate?: string | Date;
    reference?: string | null;
    decisionDate?: string | Date | null;
};

export type ContractPeriodDTO = {
    startDate: string | Date;
    endDate: string | Date;
};
