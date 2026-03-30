export const ROUTES = {
  LOGIN: "/login",
  HOME: "/",
  TRANSACTIONS: "/transactions",
  TRANSACTIONS_DETAIL: "/transactions/:id",
  RULES: "/rules",
  CREATE_RULE: "/create-rule",
  RULE_DETAIL: "/rules/:id",
  CASE_MANAGEMENT: "/case-management",
  CASE_MANAGEMENT_DETAIL: "/case-management/:id",
  USER_MANAGEMENT: "/user-management",
  VERIFICATIONS: "/verifications",
  INTEGRATIONS: "/integrations",
};

export const API_BASE_URL = import.meta.env.VITE_API_URL;
export const ML_API_BASE_URL = import.meta.env.VITE_ML_API_URL;
export const AI_API_BASE_URL = import.meta.env.VITE_AI_API_URL;

export const API_URL = {
  TRANSACTIONS: `/transactions`,
  TRANSACTIONS_DETAIL: `/transactions/:id`,
  CHECK_RULE: `/rules/check`,
  RULE: `/rules`,
  RULE_DETAIL: `/rules/:id`,
  SETTING_CONFIG: `/config`,
  USERS: `/users`,
  REGISTER_USER: `/auth/register`,
  CASES: `/cases`,
  DASHBOARD: `/dashboard`,
};

export const ML_API_URL = {
  MODELS: `/ai/ml/models`,
  ACTIVATE_MODEL: `/ai/ml/activate`,
};

type Condition = {
  field: string;
  operator: string;
  value: string | number | (string | number)[];
};

type Group = {
  AND?: (Condition | Group)[];
  OR?: (Condition | Group)[];
};

export function jsonToRuleString(input: Condition | Group): string {
  const operatorMap: Record<string, string> = {
    EQUAL: "=",
    "!=": "!=",
    MORE: ">",
    LESS: "<",
    MORE_AND_EQUAL: ">=",
    LESS_AND_EQUAL: "<=",
    LIKE: "LIKE",
    ILIKE: "ILIKE",
    IN: "IN",
    NOT_IN: "NOT IN",
  };

  function formatValue(val: string | number): string {
    return typeof val === "number" ? val.toString() : `"${val}"`;
  }

  function convert(rule: Condition | Group): string {
    if ("field" in rule) {
      const op = operatorMap[rule.operator] || rule.operator;
      if (Array.isArray(rule.value)) {
        const list = rule.value.map(formatValue).join(", ");
        return `${rule.field} ${op} (${list})`;
      } else {
        return `${rule.field} ${op} ${formatValue(rule.value)}`;
      }
    }

    const logic = rule.AND ? "AND" : "OR";
    const conditions = rule.AND || rule.OR || [];
    const str = conditions.map(convert).join(` ${logic} `);
    return conditions.length > 1 ? `${str}` : str;
  }

  return convert(input);
}
