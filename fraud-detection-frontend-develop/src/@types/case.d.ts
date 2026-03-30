import type { CasePriority, CaseStatus } from "@/constants/case";
import type { Transaction } from "./transaction";

export interface Case {
  id: number;
  caseName: string | null;
  aggregationField: {
    field: string;
    value: string;
  };
  user: {
    firstName: string;
    lastName: string;
    email: string;
    id: number;
  } | null;
  updatedAt: string;
  status: CaseStatus;
  priority: CasePriority;
}

export interface ICaseDetail {
  id: number;
  caseName: string | null;
  subject: string | null;
  aggregationField: {
    field: string;
    value: string;
  };
  user: {
    firstName: string;
    lastName: string;
    email: string;
    id: number;
  } | null;
  rule: {
    id: number;
    decisionFunctionName: string;
    ruleParams: any;
    isUseMlScore: boolean;
  } | null;
  transactions: Transaction[];
}
