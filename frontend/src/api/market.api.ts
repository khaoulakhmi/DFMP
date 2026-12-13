import api from "./axios";
import { toQueryParams } from "./queryParams";

import type {
  ContractPeriodDTO,
  CreateMarketDTO,
  Market,
  MarketStatus,
  RenewMarketDTO,
  ReplaceMarketDTO,
  UpdateMarketDTO,
  UpdateMarketStatusDTO,
  MarketItem,
    SetMarketItemsDTO,
} from "@/shared/types/market.types";

import type {
  ListParams,
  PaginatedResponse,
} from "@/shared/types/pagination.types";

export type MarketSortField =
  | "id"
  | "marketNumber"
  | "date"
  | "status"
  | "createdAt"
  | "updatedAt";

export type MarketListParams = ListParams<MarketSortField> & {
  providerId?: string | undefined;
  lotId?: number | undefined;
  status?: MarketStatus | undefined;
};

export const marketApi = {
  list: async (
    params: MarketListParams = {},
  ): Promise<PaginatedResponse<Market>> => {
    const { data } = await api.get<PaginatedResponse<Market>>("/markets", {
      params: toQueryParams(params),
    });

    return data;
  },

  getById: async (id: number): Promise<Market> => {
    const { data } = await api.get<Market>(`/markets/${id}`);
    return data;
  },

  create: async (payload: CreateMarketDTO): Promise<Market> => {
    const { data } = await api.post<Market>("/markets", payload);
    return data;
  },

  update: async (id: number, payload: UpdateMarketDTO): Promise<Market> => {
    const { data } = await api.patch<Market>(`/markets/${id}`, payload);

    return data;
  },

  updateStatus: async (
    id: number,
    payload: UpdateMarketStatusDTO,
  ): Promise<Market> => {
    const { data } = await api.patch<Market>(`/markets/${id}/status`, payload);

    return data;
  },

  setItems: async (
    id: number,
    payload: SetMarketItemsDTO,
  ): Promise<MarketItem[]> => {
    const { data } = await api.put<MarketItem[]>(
      `/markets/${id}/items`,
      payload,
    );
    return data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/markets/${id}`);
  },

  // Same market and provider, later end date; returns the market with its history.
  renew: async (id: number, payload: RenewMarketDTO): Promise<Market> => {
    const { data } = await api.post<Market>(`/markets/${id}/renewals`, payload);
    return data;
  },

  // Creates a new market (other provider, same lot) linked to `id`.
  replace: async (id: number, payload: ReplaceMarketDTO): Promise<Market> => {
    const { data } = await api.post<Market>(
      `/markets/${id}/replacement`,
      payload,
    );
    return data;
  },

  // Records the period of a market that has none (once).
  setContractPeriod: async (
    id: number,
    payload: ContractPeriodDTO,
  ): Promise<Market> => {
    const { data } = await api.put<Market>(
      `/markets/${id}/contract-period`,
      payload,
    );
    return data;
  },
};
