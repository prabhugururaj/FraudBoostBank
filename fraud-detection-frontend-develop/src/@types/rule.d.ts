interface Rule {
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ruleParams: any;
  id: string;
  aggregationField: {
    field: string;
    value: string;
  };
}
