import type { Designation } from "./designation.types";
import type { Lot } from "./lot.types";

export const AVSStatus = {
  FONDU: "FONDU",
  NON_FONDU: "NON_FONDU",
} as const;

export type SpecificationStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "VALIDATED"
  | "ATTRIBUTED";

// One publication in the newspapers (round 1, then round 2 after an edit...).
export type SpecificationPublication = {
  id: number;
  specificationsId: number;
  round: number;
  arabicJournal: string | null;
  arabicDate: string | null;
  frenchJournal: string | null;
  frenchDate: string | null;
  arabicOnlineJournal: string | null;
  frenchOnlineJournal: string | null;
  createdAt: string;
};

export type PublishSpecificationDTO = {
  arabicJournal?: string | null;
  arabicDate?: string | null;
  frenchJournal?: string | null;
  frenchDate?: string | null;
  arabicOnlineJournal?: string | null;
  frenchOnlineJournal?: string | null;
};
export type AVSStatus = (typeof AVSStatus)[keyof typeof AVSStatus];

export type Tendering = {
  id: number;
  specificationsId: number;
  openingDate: string | null;
  techEvalDate: string | null;
  finEvalDate: string | null;
  attributionDate: string | null;
  delayPeriodDays: number;
  appealDate: string | null;
  appealDepositDate: string | null;
  appealResult: string | null;
  programmingDate: string | null;
  avsStatus: AVSStatus | null;
};

export type Specification = {
  id: number;
  type: string;
  designationId: number;
  minAmount: number;
  maxAmount: number;
  year: number;
  depositDateCM: string | null;
  sessionDate: string | null;
  visaDate: string | null;
  visaNumber: string | null;
  status: SpecificationStatus;
  // Only on the detail endpoint, newest round first.
  publications?: SpecificationPublication[];
  designation?: Designation;
  lots?: Lot[];
  tendering?: Tendering | null;
  // Present on list responses, which omit the full lot list.
  _count?: { lots: number };
};

export type TenderingPayload = {
  openingDate?: string | null;
  techEvalDate?: string | null;
  finEvalDate?: string | null;
  attributionDate?: string | null;
  delayPeriodDays?: number;
  appealDate?: string | null;
  appealDepositDate?: string | null;
  appealResult?: string | null;
  programmingDate?: string | null;
  avsStatus?: AVSStatus | null;
};

export type CreateSpecificationDTO = {
  type: string;
  designationId: number;
  minAmount: number;
  maxAmount: number;
  year: number;
  depositDateCM?: string | null;
  sessionDate?: string | null;
  visaDate?: string | null;
  visaNumber?: string | null;
  lotIds?: number[];
  tendering?: TenderingPayload;
};

export type UpdateSpecificationDTO = Partial<CreateSpecificationDTO>;
