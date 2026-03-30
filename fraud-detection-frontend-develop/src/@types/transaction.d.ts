import type { CasePriority } from "@/constants/case";

export interface Transaction {
  id: number;
  fullName: string;
  gender: string;
  address: string;
  creditCardNumber: string;
  dateOfBirth: string;
  job: string;
  lat: number;
  long: number;
  merchant: string;
  merchLat: number;
  merchLong: number;
  category: string;
  amount: number;
  time: string;
  status: string;
  isFraud: boolean;
  fraudLevel: CasePriority | null;
  fraudHistory: {
    fraudDetectBy: string;
    reason: string;
    riskScore: number;
    rule: {
      decisionFunctionName: string;
      description: string;
      instruction: string;
      isUseMlScore: boolean;
      timeFrameDays: number;
      timeFrameHours: number;
      timeFrameMinutes: number;
      ruleTags: string[];
      startDate: string;
      endDate: string;
      ruleParams: {
        AND: [
          {
            field: string;
            operator: string;
            value: string;
          },
          {
            field: string;
            operator: string;
            value: string;
          }
        ];
      };
      id: number;
      createdAt: string;
      updatedAt: string;
    };
  };
}
