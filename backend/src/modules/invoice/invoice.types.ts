
export type CreateInvoiceDTO = {
    invoiceNumber: string;
    marketId: number;
    amount: string;
    quantity: number;
};

export type UpdateInvoiceDTO = Partial<CreateInvoiceDTO>;