export type CreateLotDTO = {
    name: string;
    designationId: number;
    specificationsId?: number | null;
}

export type UpdateLotDTO = {
    name?: string;
    designationId?: number;
    specificationsId?: number | null;
}
