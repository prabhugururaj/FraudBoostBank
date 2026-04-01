import { ArrowLeftIcon, Loader2, Plus, Trash, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import { API_URL } from "@/ultils/constants";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useList } from "react-use";
import {
  Form,
  FormControl,
  FormLabel,
  FormField,
  FormItem,
  FormMessage,
} from "../ui/form";
import { Input, Textarea } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

import ModelIcon from "@/assets/model.svg";
import ApiIcon from "@/assets/api.svg";
import AiIcon from "@/assets/ai.svg";
import DataIcon from "@/assets/data.svg";
import McpIcon from "@/assets/mcp.svg";
import { Fragment, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/ultils/axios";
import aiApi from "@/ultils/ai-axios";
import useFetch from "@/hook/use-fetch";
import { toast } from "sonner";
import { Switch } from "../ui/switch";
import { Label } from "../ui/label";
import useFetchList from "@/hook/use-fetch-list";

interface RuleParams {
  data: {
    responseFrom: string;
    responseFromValue: string;
    condition: string;
    registered: string;
    rules: {
      field: string;
      value: string | boolean | number;
      operator: string;
      uid: string;
      type: string;
      model_id?: string;
      des?: string;
    }[];
  };
  nextCondition?: string;
  uid: string;
}

const DEFAULT_RULE_PARAMS: RuleParams = {
  data: {
    responseFrom: "inputPayload",
    responseFromValue: "",
    condition: "",
    registered: "",
    rules: [
      {
        field: "",
        value: "",
        operator: "",
        uid: generateUID(),
        type: "column",
      },
    ],
  },
  nextCondition: "AND",
  uid: generateUID(),
};

function generateUID(): string {
  return (
    Math.random().toString(36).substr(2, 9) +
    "-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).substr(2, 9)
  );
}

interface Model {
  id: string;
  modelName: string;
}

const OLLAMA_API = "http://localhost:8300";

const EXAMPLE_PROMPTS: Record<RuleDomain, string[]> = {
  merchant: [
    "Reject merchant if paid-up capital is below RM 100 and SSM status is flagged",
    "Flag if cash deposit ratio exceeds 50% or there are more than 3 negative balance incidents",
    "Reject if director has sanctions match and company reputation score is below 40",
  ],
  transaction: [
    "Flag transactions over RM 5,000 where ML fraud score is above 0.6",
    "Block transactions from misc_pos category above RM 8,000",
    "Review transactions above RM 10,000 using AI Agent assessment",
  ],
};

const NaturalLanguageRuleBuilder = ({
  onRuleCreated,
  domain = "merchant",
}: {
  onRuleCreated: () => void;
  domain?: RuleDomain;
}) => {
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatedRule, setGeneratedRule] = useState<any>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const generateRule = async () => {
    if (!prompt.trim()) return;
    setGenerating(true);
    setError("");
    setGeneratedRule(null);
    setSaved(false);

    try {
      const resp = await fetch(`${OLLAMA_API}/generate-rule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `[Domain: ${domain === "merchant" ? "Merchant Onboarding" : "Credit Card Transaction"}] ${prompt.trim()}`,
        }),
      });
      const data = await resp.json();
      if (data.generated_rule) {
        setGeneratedRule(data.generated_rule);
      } else {
        setError("Could not generate a rule. Try rephrasing.");
      }
    } catch (err) {
      setError("Failed to connect to the rule generation service.");
    }
    setGenerating(false);
  };

  const saveRule = async () => {
    if (!generatedRule) return;
    setSaving(true);
    try {
      let params = generatedRule.ruleParams;
      if (Array.isArray(params)) {
        params = params.length === 1 ? params[0] : { AND: params };
      }
      await api.post(API_URL.RULE, {
        decisionFunctionName: generatedRule.decisionFunctionName,
        isUseMlScore: generatedRule.isUseMlScore || false,
        aggregationField: generatedRule.aggregationField || {
          field: "cc_num",
          value: "cc_num",
        },
        ruleParams: params,
      });
      setSaved(true);
      toast.success("Rule created successfully!");
      onRuleCreated();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to save rule");
    }
    setSaving(false);
  };

  const formatConditions = (params: any, depth = 0): string => {
    if (!params) return "";
    const indent = "  ".repeat(depth);
    if (Array.isArray(params)) {
      if (params.length === 1) return formatConditions(params[0], depth);
      return params
        .map((c: any) => formatConditions(c, depth + 1))
        .join(`\n${indent}AND\n`);
    }
    if (params.AND) {
      return params.AND.map((c: any) => formatConditions(c, depth + 1)).join(
        `\n${indent}AND\n`,
      );
    }
    if (params.OR) {
      return params.OR.map((c: any) => formatConditions(c, depth + 1)).join(
        `\n${indent}OR\n`,
      );
    }
    const src =
      params.type === "models"
        ? `[Model: ${params.des || "ML"}] `
        : params.type === "third party"
          ? `[API: ${params.des || "External"}] `
          : params.type === "AI"
            ? `[AI Agent] `
            : "";
    return `${indent}${src}${params.field} ${params.operator} ${params.value}`;
  };

  return (
    <Card className="mb-2">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <img src={AiIcon} alt="ai" className="w-6 h-6" />
          Create Rules with Natural Language
        </CardTitle>
        <CardDescription>
          Describe a fraud detection rule in plain English and we'll generate it
          automatically using AI.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-3">
          <div className="flex-1">
            <div className="relative">
              <Input
                placeholder="e.g., Flag transactions over RM 5,000 where ML fraud score is above 0.6"
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  setError("");
                  setSaved(false);
                  setGeneratedRule(null);
                }}
                onKeyDown={(e) => e.key === "Enter" && generateRule()}
                disabled={generating}
                className="pr-24 h-11"
              />
              <Button
                onClick={generateRule}
                disabled={!prompt.trim() || generating}
                className="absolute right-1 top-1 h-9 px-4"
                size="sm"
              >
                {generating ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Plus className="w-4 h-4 mr-1" />
                )}
                {generating ? "Generating..." : "Generate Rule"}
              </Button>
            </div>

            {/* Example prompts */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {(EXAMPLE_PROMPTS[domain] || EXAMPLE_PROMPTS.merchant).map(
                (ex, i) => (
                  <button
                    key={i}
                    onClick={() => setPrompt(ex)}
                    className="text-[11px] text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-full px-3 py-1 cursor-pointer transition-colors"
                  >
                    {ex.length > 60 ? ex.slice(0, 57) + "..." : ex}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {/* Generated rule preview */}
        {generatedRule && (
          <div className="mt-4 border border-gray-200 rounded-xl overflow-hidden animate-fadeIn">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm">
                  {generatedRule.decisionFunctionName}
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  Aggregation: {generatedRule.aggregationField?.field || "—"} •
                  ML Score:{" "}
                  {generatedRule.isUseMlScore ? "Enabled" : "Disabled"}
                </div>
              </div>
              <div className="flex gap-2">
                {!saved ? (
                  <Button
                    onClick={saveRule}
                    disabled={saving}
                    size="sm"
                    className="h-8"
                  >
                    {saving ? (
                      <Loader2 className="w-3 h-3 animate-spin mr-1" />
                    ) : null}
                    {saving ? "Saving..." : "Save Rule"}
                  </Button>
                ) : (
                  <div className="flex items-center gap-1 text-green-600 text-sm font-medium px-3">
                    ✓ Saved
                  </div>
                )}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs font-medium text-gray-500 mb-1">
                Rule Logic:
              </div>
              <pre className="text-xs bg-gray-50 rounded-lg p-3 font-mono whitespace-pre-wrap text-gray-700">
                {formatConditions(generatedRule.ruleParams)}
              </pre>
            </div>
            <div className="px-4 py-2 bg-gray-50 border-t border-gray-100">
              <details className="text-[11px] text-gray-400">
                <summary className="cursor-pointer hover:text-gray-600">
                  View raw JSON
                </summary>
                <pre className="mt-2 text-[10px] bg-white rounded p-2 overflow-auto max-h-[200px]">
                  {JSON.stringify(generatedRule, null, 2)}
                </pre>
              </details>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const CreateRule = () => {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  const { data: models } = useFetch<Model[]>("/models");
  useFetch<{ name: string; type: string }[]>("/clients");

  // Fetch ML models, API & MCP catalogs from extract service
  const [mlCatalog, setMlCatalog] = useState<MLModelDef[]>([]);
  const [apiCatalog, setApiCatalog] = useState<APIDef[]>([]);
  const [mcpCatalog, setMcpCatalog] = useState<MCPCatalogDef[]>([]);
  useEffect(() => {
    fetch("http://localhost:8300/ml-models")
      .then((r) => r.json())
      .then(setMlCatalog)
      .catch(() => {});
    fetch("http://localhost:8300/api-catalog")
      .then((r) => r.json())
      .then(setApiCatalog)
      .catch(() => {});
    fetch("http://localhost:8300/mcp-catalog")
      .then((r) => r.json())
      .then(setMcpCatalog)
      .catch(() => {});
  }, []);

  const [page] = useState(1);
  const [pageSize] = useState(100);
  const {
    data: rules,
    loading: loadingRule,
    refresh,
  } = useFetchList<Rule>(
    `${API_URL.RULE}?pageNumber=${page}&pageSize=${pageSize}`,
  );

  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [ruleName, setRuleName] = useState("");
  const [ruleDomain, setRuleDomain] = useState<RuleDomain>("merchant");
  const domainCfg = DOMAIN_CONFIG[ruleDomain];
  const [isUseModel, setIsUseModel] = useState(false);
  const [aggregationField, setAggregationField] = useState({
    value: "",
    field: "",
  });
  const [ruleParams, { updateAt, push, removeAt, set }] = useList([
    DEFAULT_RULE_PARAMS,
  ]);

  const [ruleNameError, setRuleNameError] = useState("");
  const [aggregationFieldError, setAggregationFieldError] = useState("");

  const handleAddRule = () => {
    if (!ruleName) {
      setRuleNameError("Rule name is required");
      return;
    }
    if (!aggregationField.field || aggregationField.value === "") {
      setAggregationFieldError("Aggregation field is required");
      return;
    }

    const logic = toLogicTree(ruleParams as RuleParams[]);

    setLoading(true);
    api
      .post(API_URL.RULE, {
        decisionFunctionName: ruleName,
        aggregationField: aggregationField,
        ruleParams: logic,
        isUseMlScore: isUseModel,
      })
      .then(() => {
        set([DEFAULT_RULE_PARAMS]);
        setRuleName("");
        setAggregationField({
          value: "",
          field: "",
        });
        setIsUseModel(false);
        refresh();
        toast.success("Rule added successfully");
      })
      .catch((err) => {
        toast.error(err.response.data.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  /* integration config panels moved to /integrations page */

  const renderFeild = (
    item: RuleParams,
    rule: {
      field: string;
      value: string | boolean | number;
      operator: string;
      uid: string;
    },
    indexRule: number,
    index: number,
  ) => {
    if (item.data.responseFrom === "model") {
      const selectedModel = mlCatalog.find(
        (m) => `${m.id}` === item.data.responseFromValue,
      );
      const outputFields = selectedModel
        ? Object.entries(selectedModel.output).map(([k, v]) => ({
            name: k,
            desc: v.description,
          }))
        : [];
      return (
        <FormField
          control={form.control}
          name={`ruleParams.${index}.data.condition` as const}
          render={() => (
            <FormItem className="flex-1">
              <FormLabel>Output Field</FormLabel>
              <FormControl>
                <Select
                  value={rule.field}
                  onValueChange={(value) => {
                    updateAt(indexRule, {
                      ...item,
                      data: {
                        ...item.data,
                        rules: item.data.rules.map((r) =>
                          r.uid === rule.uid ? { ...r, field: value } : r,
                        ),
                      },
                    });
                  }}
                >
                  <SelectTrigger className="w-full" value={`${rule.field}`}>
                    <SelectValue
                      placeholder={
                        selectedModel
                          ? "Select Output Field"
                          : "Select a model first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {outputFields.map((f) => (
                      <SelectItem key={f.name} value={f.name}>
                        <div className="flex items-center gap-2">
                          <span className="font-mono">{f.name}</span>
                          <span className="text-[10px] text-gray-400">
                            {f.desc}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }
    if (item.data.responseFrom === "api") {
      const selectedApi = apiCatalog.find(
        (a) => `${a.id}` === item.data.responseFromValue,
      );
      const outputFields = selectedApi ? selectedApi.output_fields : [];
      return (
        <FormField
          control={form.control}
          name={`ruleParams.${index}.data.condition` as const}
          render={() => (
            <FormItem className="flex-1">
              <FormLabel>Response Field</FormLabel>
              <FormControl>
                <Select
                  value={rule.field}
                  onValueChange={(value) => {
                    updateAt(indexRule, {
                      ...item,
                      data: {
                        ...item.data,
                        rules: item.data.rules.map((r) =>
                          r.uid === rule.uid ? { ...r, field: value } : r,
                        ),
                      },
                    });
                  }}
                >
                  <SelectTrigger className="w-full" value={`${rule.field}`}>
                    <SelectValue
                      placeholder={
                        selectedApi
                          ? "Select Response Field"
                          : "Select an API first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {outputFields.map((f) => (
                      <SelectItem key={f.name} value={f.name}>
                        <div className="flex items-center gap-2">
                          <span className="font-mono">{f.name}</span>
                          <span className="text-[10px] text-gray-400">
                            {f.description}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }
    // if (item.data.responseFrom === "ai") return <div>ai</div>;
    // if (item.data.responseFrom === "data") return <div>data</div>;
    if (item.data.responseFrom === "mcp") {
      const selectedMcp = mcpCatalog.find(
        (m) => `${m.id}` === item.data.responseFromValue,
      );
      const activeTools = selectedMcp
        ? selectedMcp.tools.filter((t) => t.enabled)
        : [];
      return (
        <FormField
          control={form.control}
          name={`ruleParams.${index}.data.condition` as const}
          render={() => (
            <FormItem className="flex-1">
              <FormLabel>Tool</FormLabel>
              <FormControl>
                <Select
                  value={rule.field}
                  onValueChange={(value) => {
                    updateAt(indexRule, {
                      ...item,
                      data: {
                        ...item.data,
                        rules: item.data.rules.map((r) =>
                          r.uid === rule.uid
                            ? {
                                ...r,
                                field: value,
                                des: selectedMcp?.name || "",
                              }
                            : r,
                        ),
                      },
                    });
                  }}
                >
                  <SelectTrigger className="w-full" value={`${rule.field}`}>
                    <SelectValue
                      placeholder={
                        selectedMcp
                          ? "Select Tool"
                          : "Select an MCP server first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {activeTools.map((t) => (
                      <SelectItem key={t.name} value={t.name}>
                        <div className="flex items-center gap-2">
                          <span className="font-mono">{t.name}</span>
                          <span className="text-[10px] text-gray-400">
                            {t.description.slice(0, 50)}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }
    if (item.data.responseFrom === "inputPayload") {
      return (
        <FormField
          control={form.control}
          name={`ruleParams.${index}.data.condition` as const}
          render={() => (
            <FormItem className="flex-1">
              <FormLabel>Field</FormLabel>
              <FormControl>
                <Select
                  value={rule.field}
                  onValueChange={(value) => {
                    updateAt(indexRule, {
                      ...item,
                      data: {
                        ...item.data,
                        rules: item.data.rules.map((r) =>
                          r.uid === rule.uid
                            ? {
                                ...r,
                                field: value,
                              }
                            : r,
                        ),
                      },
                    });
                  }}
                >
                  <SelectTrigger className="w-full" value={`${rule.field}`}>
                    <SelectValue placeholder="Select Field" />
                  </SelectTrigger>
                  <SelectContent>
                    {domainCfg.columns?.map((item) => (
                      <SelectItem key={item.name} value={`${item.name}`}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }
    return <></>;
  };

  const renderComparator = (
    item: RuleParams,
    rule: {
      field: string;
      value: string | boolean | number;
      operator: string;
      uid: string;
    },
    indexRule: number,
    index: number,
  ) => {
    if (item.data.responseFrom === "aiAgent") {
      return <></>;
    }

    if (item.data.responseFrom === "model") {
      return (
        <FormField
          control={form.control}
          name={`ruleParams.${index}.data.condition` as const}
          render={() => (
            <FormItem className="flex-1" onChange={() => {}}>
              <FormLabel>Comparator</FormLabel>
              <FormControl>
                <Select
                  value={rule.operator}
                  onValueChange={(value) => {
                    console.log("item", item);
                    updateAt(indexRule, {
                      ...item,
                      data: {
                        ...item.data,
                        rules: item.data.rules.map((r) =>
                          r.uid === rule.uid
                            ? {
                                ...r,
                                operator: value,
                              }
                            : r,
                        ),
                      },
                    });
                  }}
                >
                  <SelectTrigger className="w-[100%]">
                    <SelectValue placeholder="Select Response From" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="equals">Equals</SelectItem>
                    <SelectItem value="greaterThan">Greater Than</SelectItem>
                    <SelectItem value="lessThan">Less Than</SelectItem>
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }

    return (
      <FormField
        control={form.control}
        name={`ruleParams.${index}.data.condition` as const}
        render={() => (
          <FormItem className="flex-1" onChange={() => {}}>
            <FormLabel>Comparator</FormLabel>
            <FormControl>
              <Select
                value={rule.operator}
                onValueChange={(value) => {
                  console.log("item", item);
                  updateAt(indexRule, {
                    ...item,
                    data: {
                      ...item.data,
                      rules: item.data.rules.map((r) =>
                        r.uid === rule.uid
                          ? {
                              ...r,
                              operator: value,
                            }
                          : r,
                      ),
                    },
                  });
                }}
              >
                <SelectTrigger className="w-[100%]">
                  <SelectValue placeholder="Select Response From" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="equals">Equals</SelectItem>
                  <SelectItem value="contains">Contains</SelectItem>
                  <SelectItem value="greaterThan">Greater Than</SelectItem>
                  <SelectItem value="lessThan">Less Than</SelectItem>
                  <SelectItem value="inList">In List</SelectItem>
                </SelectContent>
              </Select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };

  const renderValue = (
    item: RuleParams,
    rule: {
      field: string;
      value: string | boolean | number;
      operator: string;
      uid: string;
    },
    indexRule: number,
    index: number,
  ) => {
    if (item.data.responseFrom === "aiAgent") {
      return (
        <FormField
          control={form.control}
          name={`ruleParams.${index}.data.condition` as const}
          render={() => (
            <FormItem className="flex-1">
              <FormLabel>Value</FormLabel>
              <FormControl>
                <Switch
                  checked={rule.value as boolean}
                  onCheckedChange={(checked) => {
                    updateAt(indexRule, {
                      ...item,
                      data: {
                        ...item.data,
                        rules: item.data.rules.map((r) =>
                          r.uid === rule.uid ? { ...r, value: checked } : r,
                        ),
                      },
                    });
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }

    return (
      <FormField
        control={form.control}
        name={`ruleParams.${index}.data.condition` as const}
        render={() => (
          <FormItem className="flex-1">
            <FormLabel>Value</FormLabel>
            <FormControl>
              <Input
                placeholder="eg., 100"
                className="w-full"
                onChange={(e) => {
                  updateAt(indexRule, {
                    ...item,
                    data: {
                      ...item.data,
                      rules: item.data.rules.map((r) =>
                        r.uid === rule.uid
                          ? {
                              ...r,
                              value: e.target.value,
                              type:
                                item.data.responseFrom === "model"
                                  ? "models"
                                  : item.data.responseFrom === "api"
                                    ? "third party"
                                    : item.data.responseFrom === "mcp"
                                      ? "mcp"
                                      : item.data.responseFrom === "ai"
                                        ? "AI"
                                        : item.data.responseFrom === "data"
                                          ? "data"
                                          : "column",
                              model_id: item.data.responseFromValue || "",
                              des: item.data.responseFromValue
                                ? models?.find(
                                    (m) =>
                                      +m.id === +item.data.responseFromValue,
                                  )?.modelName || ""
                                : "",
                            }
                          : r,
                      ),
                    },
                  });
                }}
                value={rule.value as string}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };

  return (
    <div className="p-4 max-w-7xl mx-auto text-left">
      <div className="text-3xl font-bold text-primary mb-2">
        Rule Integrations
      </div>
      <div className="text-sm text-gray-500 mb-4">
        Enhance your fraud detection capabilities by integrating your own
        resources.
      </div>

      {/* ── Natural Language Rule Builder ── */}
      <NaturalLanguageRuleBuilder
        domain={ruleDomain}
        onRuleCreated={() => {
          refresh();
        }}
      />

      {/* Integrations summary */}
      <Card
        className="mt-6 cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
        onClick={() => navigate("/integrations")}
      >
        <CardHeader className="pb-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Connected Integrations</CardTitle>
            <div className="text-sm text-primary font-medium hover:underline">
              Manage Integrations →
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-3">
          <div className="grid grid-cols-4 gap-3">
            {[
              {
                icon: ModelIcon,
                label: "Models",
                count: "2 models",
                desc: "XGBoost, Neural Network",
              },
              {
                icon: ApiIcon,
                label: "APIs",
                count: "6 APIs",
                desc: "SSM, MyKad, CTOS, MaxMind, Socure, Dow Jones",
              },
              {
                icon: McpIcon,
                label: "MCP Servers",
                count: "4 servers",
                desc: "Web Search, Sanctions, Doc Verify, Txn Intel",
              },
              {
                icon: DataIcon,
                label: "Data Sources",
                count: "—",
                desc: "Configure data connections",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-3 rounded-lg border border-gray-100 bg-gray-50/50 p-3"
              >
                <img src={item.icon} alt="" className="w-8 h-8 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-gray-800">
                    {item.count}
                  </div>
                  <div className="text-[10px] text-gray-400 leading-tight">
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Rule Builder</CardTitle>
              <div className="text-sm text-gray-500 mt-1">
                Create custom rules based on the response from your
                integrations.
              </div>
            </div>
          </div>
          {/* Domain Tabs */}
          <div className="flex gap-2 mt-4">
            {(
              Object.entries(DOMAIN_CONFIG) as [
                RuleDomain,
                (typeof DOMAIN_CONFIG)["transaction"],
              ][]
            ).map(([key, cfg]) => (
              <button
                key={key}
                onClick={() => setRuleDomain(key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer border ${
                  ruleDomain === key
                    ? "bg-primary text-white border-primary shadow-sm"
                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                }`}
              >
                <span>{cfg.icon}</span>
                <div className="text-left">
                  <div className="leading-tight">{cfg.label}</div>
                  <div
                    className={`text-[10px] leading-tight mt-0.5 ${ruleDomain === key ? "text-white/70" : "text-gray-400"}`}
                  >
                    {cfg.description}
                  </div>
                </div>
              </button>
            ))}
          </div>
          {/* Domain schema info */}
          <div className="mt-3 flex gap-4 text-[11px] text-gray-400">
            <span>📋 {domainCfg.columns.length} input fields</span>
            <span>
              🤖 {domainCfg.models.length} model(s):{" "}
              {domainCfg.models.join(", ")}
            </span>
            <span>
              🌐 {domainCfg.apis.length} API(s): {domainCfg.apis.join(", ")}
            </span>
            <span>
              🔌 {domainCfg.mcpTools.length} MCP tool(s):{" "}
              {domainCfg.mcpTools.join(", ")}
            </span>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <Form {...form}>
            <form onSubmit={(e) => e.preventDefault()}>
              {/* ── Row 1: Name + Aggregation ── */}
              <div className="grid grid-cols-[2fr_1fr_1fr] gap-4 mb-5">
                <FormField
                  control={form.control}
                  name="ruleName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs text-gray-500 font-medium">
                        Rule Name
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="eg., High-Risk Transaction"
                          {...field}
                          value={ruleName}
                          onChange={(e) => {
                            setRuleNameError("");
                            setRuleName(e.target.value);
                          }}
                          className="h-10"
                        />
                      </FormControl>
                      <FormMessage>{ruleNameError}</FormMessage>
                    </FormItem>
                  )}
                />
                <FormItem>
                  <FormLabel className="text-xs text-gray-500 font-medium">
                    Group By Field
                  </FormLabel>
                  <Select
                    value={aggregationField.field}
                    onValueChange={(v) => {
                      setAggregationFieldError("");
                      setAggregationField({ ...aggregationField, field: v });
                    }}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Select Field" />
                    </SelectTrigger>
                    <SelectContent>
                      {domainCfg.columns?.map((c) => (
                        <SelectItem key={c.name} value={c.name}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage>{aggregationFieldError}</FormMessage>
                </FormItem>
                <FormItem>
                  <FormLabel className="text-xs text-gray-500 font-medium">
                    Group By Value
                  </FormLabel>
                  <Input
                    placeholder="eg., cc_num"
                    value={aggregationField.value}
                    onChange={(e) => {
                      setAggregationFieldError("");
                      setAggregationField({
                        ...aggregationField,
                        value: e.target.value,
                      });
                    }}
                    className="h-10"
                  />
                </FormItem>
              </div>

              {/* ── Row 2: ML toggle ── */}
              <div className="flex items-center gap-3 mb-6 text-sm">
                <Switch
                  checked={isUseModel}
                  onCheckedChange={setIsUseModel}
                  id="use-model"
                />
                <Label
                  htmlFor="use-model"
                  className="text-gray-600 cursor-pointer"
                >
                  Enable ML Model Scoring
                </Label>
              </div>

              {/* ── Conditions ── */}
              <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
                  <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                    Conditions
                  </div>
                  <div className="text-[10px] text-gray-400">
                    Each row can use a different source. Connect with AND/OR.
                  </div>
                </div>
                <div className="p-4 space-y-0">
                  {ruleParams.map((item, indexRule) => {
                    const rule = item.data.rules[0] || {
                      field: "",
                      value: "",
                      operator: "",
                      uid: generateUID(),
                      type: "column",
                    };
                    const sourceType = item.data.responseFrom || "inputPayload";
                    const SOURCE_OPTS = [
                      {
                        value: "inputPayload",
                        label: "📋 Input",
                        type: "column",
                      },
                      { value: "model", label: "🤖 Model", type: "models" },
                      { value: "api", label: "🌐 API", type: "third party" },
                      { value: "mcp", label: "🔌 MCP", type: "mcp" },
                      { value: "aiAgent", label: "🧠 AI Agent", type: "AI" },
                    ];

                    const handleSourceChange = (newSource: string) => {
                      const srcDef = SOURCE_OPTS.find(
                        (s) => s.value === newSource,
                      );
                      updateAt(indexRule, {
                        ...item,
                        data: {
                          ...item.data,
                          responseFrom: newSource,
                          responseFromValue: "",
                          rules:
                            newSource === "aiAgent"
                              ? [
                                  {
                                    field: "AI_agent",
                                    value: false,
                                    operator: "IS",
                                    uid: rule.uid,
                                    type: "AI",
                                  },
                                ]
                              : [
                                  {
                                    ...rule,
                                    field: "",
                                    value: "",
                                    operator: "",
                                    type: srcDef?.type || "column",
                                    model_id: undefined,
                                    des: undefined,
                                  },
                                ],
                        },
                      });
                    };

                    return (
                      <div key={item.uid}>
                        {indexRule > 0 && (
                          <div className="flex justify-center py-2">
                            <Select
                              value={
                                item.nextCondition ||
                                ruleParams[indexRule - 1]?.nextCondition ||
                                "AND"
                              }
                              onValueChange={(v) => {
                                if (indexRule > 0)
                                  updateAt(indexRule - 1, {
                                    ...ruleParams[indexRule - 1],
                                    nextCondition: v,
                                  });
                              }}
                            >
                              <SelectTrigger className="w-[80px] h-7 text-[10px] font-bold bg-primary/10 text-primary border-primary/20 justify-center">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="AND">AND</SelectItem>
                                <SelectItem value="OR">OR</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        <div className="rounded-lg border border-gray-100 bg-gray-50/30 p-3">
                          <div className="flex items-end gap-2">
                            {/* Source selector */}
                            <div className="w-[120px] shrink-0">
                              <div className="text-[10px] text-gray-400 font-medium mb-1">
                                Source
                              </div>
                              <Select
                                value={sourceType}
                                onValueChange={handleSourceChange}
                              >
                                <SelectTrigger className="h-9 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {SOURCE_OPTS.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                      {s.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            {/* Sub-source (model/API/MCP picker) */}
                            {(sourceType === "model" ||
                              sourceType === "api" ||
                              sourceType === "mcp") && (
                              <div className="w-[180px] shrink-0">
                                <div className="text-[10px] text-gray-400 font-medium mb-1">
                                  {sourceType === "model"
                                    ? "Model"
                                    : sourceType === "api"
                                      ? "API"
                                      : "MCP Server"}
                                </div>
                                {sourceType === "model" ? (
                                  <Select
                                    value={item.data.responseFromValue}
                                    onValueChange={(v) =>
                                      updateAt(indexRule, {
                                        ...item,
                                        data: {
                                          ...item.data,
                                          responseFromValue: v,
                                        },
                                      })
                                    }
                                  >
                                    <SelectTrigger className="h-9 text-xs">
                                      <SelectValue placeholder="Select..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {mlCatalog
                                        .filter(
                                          (m) =>
                                            m.domain === ruleDomain ||
                                            m.domain === "both",
                                        )
                                        .map((m) => (
                                          <SelectItem
                                            key={m.id}
                                            value={`${m.id}`}
                                          >
                                            {m.name}
                                          </SelectItem>
                                        ))}
                                      {models
                                        ?.filter(
                                          (m) =>
                                            !mlCatalog.some(
                                              (c) => c.name === m.modelName,
                                            ),
                                        )
                                        .map((m) => (
                                          <SelectItem
                                            key={`be-${m.id}`}
                                            value={`${m.id}`}
                                          >
                                            {m.modelName}
                                          </SelectItem>
                                        ))}
                                    </SelectContent>
                                  </Select>
                                ) : sourceType === "api" ? (
                                  <Select
                                    value={item.data.responseFromValue}
                                    onValueChange={(v) =>
                                      updateAt(indexRule, {
                                        ...item,
                                        data: {
                                          ...item.data,
                                          responseFromValue: v,
                                        },
                                      })
                                    }
                                  >
                                    <SelectTrigger className="h-9 text-xs">
                                      <SelectValue placeholder="Select..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {apiCatalog
                                        .filter(
                                          (a) =>
                                            a.domain === ruleDomain ||
                                            a.domain === "both",
                                        )
                                        .map((a) => (
                                          <SelectItem
                                            key={a.id}
                                            value={`${a.id}`}
                                          >
                                            {a.name}
                                          </SelectItem>
                                        ))}
                                    </SelectContent>
                                  </Select>
                                ) : (
                                  <Select
                                    value={item.data.responseFromValue}
                                    onValueChange={(v) =>
                                      updateAt(indexRule, {
                                        ...item,
                                        data: {
                                          ...item.data,
                                          responseFromValue: v,
                                        },
                                      })
                                    }
                                  >
                                    <SelectTrigger className="h-9 text-xs">
                                      <SelectValue placeholder="Select..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {mcpCatalog
                                        .filter(
                                          (m) =>
                                            m.domain === ruleDomain ||
                                            m.domain === "both",
                                        )
                                        .map((m) => (
                                          <SelectItem
                                            key={m.id}
                                            value={`${m.id}`}
                                          >
                                            {m.name}
                                          </SelectItem>
                                        ))}
                                    </SelectContent>
                                  </Select>
                                )}
                              </div>
                            )}

                            {/* Field / Comparator / Value */}
                            <div className="flex-1">
                              {renderFeild(item, rule, indexRule, 0)}
                            </div>
                            <div className="w-[140px]">
                              {renderComparator(item, rule, indexRule, 0)}
                            </div>
                            <div className="flex-1">
                              {renderValue(item, rule, indexRule, 0)}
                            </div>

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 shrink-0 mb-1"
                              disabled={ruleParams.length <= 1}
                              onClick={() => removeAt(indexRule)}
                            >
                              <Trash2 className="w-3.5 h-3.5 text-gray-400" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-3 text-xs text-gray-500 hover:text-primary"
                    onClick={() =>
                      push({ ...DEFAULT_RULE_PARAMS, uid: generateUID() })
                    }
                    disabled={loading}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Condition
                  </Button>
                </div>
              </div>
              {/* ── Actions ── */}
              <div className="flex items-center gap-3 mt-5 pt-5 border-t border-gray-100">
                <div className="flex-1" />
                <Button onClick={handleAddRule} disabled={loading}>
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  ) : null}
                  Save Rule
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <RuleList rules={rules} loading={loadingRule} refresh={refresh} />
    </div>
  );
};

const schema = z.object({
  //   ruleTags: z.string(),
  //   description: z.string().min(1),
  //   decisionFunctionName: z.string().min(1),
  //   isUseMlScore: z.boolean(),
  //   instruction: z.string(),
  //   timeFrameDays: z.string(),
  //   timeFrameHours: z.string(),
  //   timeFrameMinutes: z.string(),
  //   startDate: z.date(),
  //   endDate: z.date(),
  //   aggregationField: z.object({
  //     field: z.string(),
  //     value: z.union([z.string(), z.number(), z.boolean()]).optional(),
  //   }),
  ruleName: z.string(),
  aggregationKey: z.string(),
  ruleParams: z.array(
    z.object({
      data: z.object({
        responseFrom: z.string().optional(),
        condition: z.string().optional(),
        rule: z.array(
          z.object({
            field: z.string().optional(),
            value: z.string().optional(),
            operator: z.string().optional(),
            uid: z.string().optional(),
          }),
        ),
      }),
      nextCondition: z.string().optional(),
    }),
  ),
});

const defaultValues = {
  //   ruleTags: "",
  //   description: "",
  //   decisionFunctionName: "",
  //   isUseMlScore: false,
  //   instruction: "",
  //   timeFrameDays: "",
  //   timeFrameHours: "",
  //   timeFrameMinutes: "",
  //   startDate: new Date(),
  //   endDate: new Date(),
  //   aggregationField: {
  //     field: "",
  //     value: "",
  //   },
  data: {
    responseFrom: "",
    condition: "",
    rule: [{ field: "", value: "", operator: "", uid: generateUID() }],
  },
  nextCondition: "",
  ruleName: "",
  aggregationKey: "",
  ruleParams: [
    {
      data: {
        responseFrom: "",
        condition: "",
        rule: [{ field: "", value: "", operator: "", uid: generateUID() }],
      },
    },
  ],
};

interface MLModelDef {
  id: number;
  name: string;
  domain: string;
  model_type: string;
  description: string;
  endpoint: string;
  version: string;
  accuracy: string;
  input_features: {
    name: string;
    type: string;
    description: string;
    example: string;
  }[];
  output: Record<string, { type: string; description: string }>;
}

interface MCPCatalogDef {
  id: number;
  name: string;
  provider: string;
  transport: string;
  url: string;
  domain: string;
  description: string;
  status: string;
  tools: {
    name: string;
    description: string;
    input: string;
    output: string;
    enabled: boolean;
  }[];
}

export const ConfigModel = ({
  setSelectedConfig,
}: {
  setSelectedConfig: (config: string) => void;
}) => {
  const [models, setModels] = useState<MLModelDef[]>([]);
  const [loadingModels, setLoadingModels] = useState(true);
  const [expandedModel, setExpandedModel] = useState<number | null>(null);
  const [modelName, setModelName] = useState("");
  const [modelEndpointUrl, setModelEndpointUrl] = useState("");
  const [authenticationToken, setAuthenticationToken] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    fetch("http://localhost:8300/ml-models")
      .then((r) => r.json())
      .then((data) => {
        setModels(data);
        if (data.length > 0) setExpandedModel(data[0].id);
      })
      .catch(() => {})
      .finally(() => setLoadingModels(false));
  }, []);

  const createModal = () => {
    setIsLoading(true);
    api
      .post("/models", {
        modelName,
        modelUrl: modelEndpointUrl,
        authToken: authenticationToken,
      })
      .then(() => {
        setIsLoading(false);
        setShowAddForm(false);
        setModelName("");
        setModelEndpointUrl("");
        toast.success("Model registered successfully");
      })
      .catch((err) => {
        toast.error(err?.response?.data?.message || "Failed to register model");
      })
      .finally(() => setIsLoading(false));
  };

  const domainBadge = (domain: string) =>
    domain === "transaction"
      ? "bg-blue-100 text-blue-700"
      : "bg-purple-100 text-purple-700";

  return (
    <div className="p-4 max-w-4xl mx-auto text-left">
      <div className="flex items-center gap-2 mb-6">
        <Button variant={"outline"} onClick={() => setSelectedConfig("")}>
          <ArrowLeftIcon className="w-4 h-4" />
          Back to Rules
        </Button>
      </div>

      <div className="text-2xl font-bold text-primary mb-1">
        Available Models
      </div>
      <div className="text-sm text-gray-500 mb-6">
        Models registered for fraud detection. Click a model to see input
        features your API needs to provide.
      </div>

      {loadingModels ? (
        <div className="text-center py-12 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin mx-auto" />
        </div>
      ) : (
        <div className="space-y-4">
          {models.map((m) => (
            <Card
              key={m.id}
              className={`transition-all ${expandedModel === m.id ? "border-primary/40 shadow-md" : ""}`}
            >
              <CardHeader
                className="cursor-pointer"
                onClick={() =>
                  setExpandedModel(expandedModel === m.id ? null : m.id)
                }
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <img src={ModelIcon} alt="" className="w-6 h-6" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{m.name}</CardTitle>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {m.description}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold rounded-full px-2.5 py-0.5 bg-gray-100 text-gray-700">
                      {m.model_type || "ML"}
                    </span>
                    <span
                      className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${domainBadge(m.domain)}`}
                    >
                      {m.domain === "transaction"
                        ? "💳 Transaction"
                        : "🏢 Merchant"}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      v{m.version}
                    </span>
                    <span className="text-[10px] font-medium text-green-600 bg-green-50 rounded-full px-2 py-0.5">
                      {m.accuracy} accuracy
                    </span>
                  </div>
                </div>
              </CardHeader>

              {expandedModel === m.id && (
                <CardContent className="pt-0">
                  <div className="text-[10px] text-gray-400 font-mono mb-3">
                    Endpoint: {m.endpoint}
                  </div>

                  {/* Input Features */}
                  <div className="mb-4">
                    <div className="text-sm font-semibold text-gray-700 mb-2">
                      Input Features ({m.input_features.length})
                    </div>
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="grid grid-cols-[1fr_80px_2fr_1fr] gap-0 px-3 py-1.5 bg-gray-50 text-[10px] font-semibold text-gray-500 border-b">
                        <span>Field</span>
                        <span>Type</span>
                        <span>Description</span>
                        <span>Example</span>
                      </div>
                      <div className="divide-y divide-gray-50 max-h-[320px] overflow-y-auto">
                        {m.input_features.map((f, i) => (
                          <div
                            key={i}
                            className="grid grid-cols-[1fr_80px_2fr_1fr] gap-0 px-3 py-1.5 text-xs"
                          >
                            <span className="font-mono font-medium text-primary">
                              {f.name}
                            </span>
                            <span className="text-gray-400">{f.type}</span>
                            <span className="text-gray-600">
                              {f.description}
                            </span>
                            <span className="text-gray-400 font-mono text-[11px]">
                              {f.example}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Output */}
                  <div>
                    <div className="text-sm font-semibold text-gray-700 mb-2">
                      Output Fields
                    </div>
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="divide-y divide-gray-50">
                        {Object.entries(m.output).map(([key, val]) => (
                          <div
                            key={key}
                            className="px-3 py-1.5 flex items-center gap-3 text-xs"
                          >
                            <span className="font-mono font-medium text-primary w-[30%]">
                              {key}
                            </span>
                            <span className="text-gray-400 w-[15%]">
                              {val.type}
                            </span>
                            <span className="text-gray-600 flex-1">
                              {val.description}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Add new model */}
      <div className="mt-6">
        {!showAddForm ? (
          <Button
            variant="outline"
            onClick={() => setShowAddForm(true)}
            className="w-full"
          >
            <Plus className="w-4 h-4 mr-2" /> Register New Model
          </Button>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Register New Model</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <FormText
                label="Model Name"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="eg., Custom Fraud Model v3"
              />
              <FormText
                label="Model Endpoint URL"
                value={modelEndpointUrl}
                onChange={(e) => setModelEndpointUrl(e.target.value)}
                placeholder="eg., https://api.model.com/v1/score"
              />
              <FormText
                label="Authentication Token (Optional)"
                value={authenticationToken}
                onChange={(e) => setAuthenticationToken(e.target.value)}
                placeholder="Enter your API key or token"
              />
              <div className="flex gap-2 mt-2">
                <Button
                  onClick={createModal}
                  disabled={isLoading || !modelName || !modelEndpointUrl}
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  ) : null}
                  Connect Model
                </Button>
                <Button variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

interface APIDef {
  id: number;
  name: string;
  category: string;
  provider: string;
  domain: string;
  endpoint: string;
  method: string;
  description: string;
  status: string;
  input_params: {
    name: string;
    type: string;
    required: boolean;
    description: string;
    example: string;
  }[];
  output_fields: { name: string; type: string; description: string }[];
}

const categoryColor: Record<string, string> = {
  "Business Verification": "bg-blue-100 text-blue-700",
  "Identity Verification": "bg-indigo-100 text-indigo-700",
  "Credit Risk": "bg-orange-100 text-orange-700",
  "Location Verification": "bg-teal-100 text-teal-700",
  "Digital Risk": "bg-pink-100 text-pink-700",
  Compliance: "bg-red-100 text-red-700",
};

export const ConfigApi = ({
  setSelectedConfig,
}: {
  setSelectedConfig: (config: string) => void;
}) => {
  const [apis, setApis] = useState<APIDef[]>([]);
  const [loadingApis, setLoadingApis] = useState(true);
  const [expandedApi, setExpandedApi] = useState<number | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [apiName, setApiName] = useState("");
  const [apiBaseUrl, setApiBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiDocUrl, setAPIDocUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch("http://localhost:8300/api-catalog")
      .then((r) => r.json())
      .then((data) => {
        setApis(data);
        if (data.length > 0) setExpandedApi(data[0].id);
      })
      .catch(() => {})
      .finally(() => setLoadingApis(false));
  }, []);

  const createAPI = () => {
    setIsLoading(true);
    api
      .post("/external_api", {
        apiName,
        apiUrl: apiBaseUrl,
        apiKey,
        apiDocUrl: apiDocUrl || apiBaseUrl,
      })
      .then(() => {
        setShowAddForm(false);
        setApiName("");
        setApiBaseUrl("");
        setApiKey("");
        setAPIDocUrl("");
        toast.success("API registered successfully");
      })
      .catch((err) => toast.error(err?.response?.data?.message || "Failed"))
      .finally(() => setIsLoading(false));
  };

  const domainBadge = (d: string) =>
    d === "transaction"
      ? "bg-blue-100 text-blue-700"
      : d === "merchant"
        ? "bg-purple-100 text-purple-700"
        : "bg-gray-100 text-gray-700";

  return (
    <div className="p-4 max-w-4xl mx-auto text-left">
      <div className="flex items-center gap-2 mb-6">
        <Button variant={"outline"} onClick={() => setSelectedConfig("")}>
          <ArrowLeftIcon className="w-4 h-4" /> Back to Rules
        </Button>
      </div>

      <div className="text-2xl font-bold text-primary mb-1">Available APIs</div>
      <div className="text-sm text-gray-500 mb-6">
        Third-party APIs for data enrichment and verification. Click an API to
        see its input/output schema.
      </div>

      {loadingApis ? (
        <div className="text-center py-12 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin mx-auto" />
        </div>
      ) : (
        <div className="space-y-4">
          {apis.map((a) => (
            <Card
              key={a.id}
              className={`transition-all ${expandedApi === a.id ? "border-primary/40 shadow-md" : ""}`}
            >
              <CardHeader
                className="cursor-pointer"
                onClick={() =>
                  setExpandedApi(expandedApi === a.id ? null : a.id)
                }
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <img src={ApiIcon} alt="" className="w-6 h-6" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{a.name}</CardTitle>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {a.provider} • {a.description.slice(0, 70)}...
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${categoryColor[a.category] || "bg-gray-100 text-gray-700"}`}
                    >
                      {a.category}
                    </span>
                    <span
                      className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${domainBadge(a.domain)}`}
                    >
                      {a.domain === "transaction"
                        ? "💳 Transaction"
                        : a.domain === "merchant"
                          ? "🏢 Merchant"
                          : "🔄 Both"}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400">
                      {a.method}
                    </span>
                  </div>
                </div>
              </CardHeader>

              {expandedApi === a.id && (
                <CardContent className="pt-0">
                  <div className="text-[10px] text-gray-400 font-mono mb-3">
                    {a.endpoint}
                  </div>

                  {/* Input Params */}
                  <div className="mb-4">
                    <div className="text-sm font-semibold text-gray-700 mb-2">
                      Request Parameters ({a.input_params.length})
                    </div>
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="grid grid-cols-[1fr_80px_50px_2fr_1fr] gap-0 px-3 py-1.5 bg-gray-50 text-[10px] font-semibold text-gray-500 border-b">
                        <span>Parameter</span>
                        <span>Type</span>
                        <span>Req</span>
                        <span>Description</span>
                        <span>Example</span>
                      </div>
                      <div className="divide-y divide-gray-50">
                        {a.input_params.map((p, i) => (
                          <div
                            key={i}
                            className="grid grid-cols-[1fr_80px_50px_2fr_1fr] gap-0 px-3 py-1.5 text-xs"
                          >
                            <span className="font-mono font-medium text-primary">
                              {p.name}
                            </span>
                            <span className="text-gray-400">{p.type}</span>
                            <span>
                              {p.required ? (
                                <span className="text-red-500">●</span>
                              ) : (
                                <span className="text-gray-300">○</span>
                              )}
                            </span>
                            <span className="text-gray-600">
                              {p.description}
                            </span>
                            <span className="text-gray-400 font-mono text-[11px] truncate">
                              {p.example}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Output Fields */}
                  <div>
                    <div className="text-sm font-semibold text-gray-700 mb-2">
                      Response Fields ({a.output_fields.length})
                    </div>
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="divide-y divide-gray-50">
                        {a.output_fields.map((f, i) => (
                          <div
                            key={i}
                            className="px-3 py-1.5 flex items-center gap-3 text-xs"
                          >
                            <span className="font-mono font-medium text-primary w-[30%]">
                              {f.name}
                            </span>
                            <span className="text-gray-400 w-[15%]">
                              {f.type}
                            </span>
                            <span className="text-gray-600 flex-1">
                              {f.description}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Add new API */}
      <div className="mt-6">
        {!showAddForm ? (
          <Button
            variant="outline"
            onClick={() => setShowAddForm(true)}
            className="w-full"
          >
            <Plus className="w-4 h-4 mr-2" /> Register New API
          </Button>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Register New API</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <FormText
                label="API Name"
                value={apiName}
                onChange={(e) => setApiName(e.target.value)}
                placeholder="eg., Custom Verification API"
              />
              <FormText
                label="Base URL"
                value={apiBaseUrl}
                onChange={(e) => setApiBaseUrl(e.target.value)}
                placeholder="eg., https://api.provider.com/v1"
              />
              <FormText
                label="API Key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Enter your API key"
              />
              <FormText
                label="Documentation URL (Optional)"
                value={apiDocUrl}
                onChange={(e) => setAPIDocUrl(e.target.value)}
                placeholder="eg., https://docs.provider.com"
              />
              <div className="flex gap-2 mt-2">
                <Button
                  onClick={createAPI}
                  disabled={isLoading || !apiName || !apiBaseUrl}
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  ) : null}{" "}
                  Connect API
                </Button>
                <Button variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export const ConfigAi = ({
  setSelectedConfig,
}: {
  setSelectedConfig: (config: string) => void;
}) => {
  const [rule, setRule] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const generateRule = () => {
    setIsLoading(true);
    aiApi
      .post("/ai/rules", {
        rules: [rule],
      })
      .then((res) => {
        console.log("res", res);
        setSelectedConfig("");
      })
      .catch((err) => {
        console.log("err", err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  return (
    <div className="p-4 max-w-3xl mx-auto text-left">
      <div className="flex items-center gap-2 mb-8">
        <Button variant={"outline"} onClick={() => setSelectedConfig("")}>
          <ArrowLeftIcon className="w-4 h-4" />
          Back to Rules
        </Button>
      </div>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Bring Your Own AI Agent</CardTitle>
          <div className="text-sm text-gray-500">
            Describe a fraud rule in plain English, and our AI will generate it.
          </div>
        </CardHeader>
        <div className="px-6 flex flex-col gap-4">
          <FormTextarea
            label="API Name"
            placeholder="eg., Identity Verification API"
            rows={5}
            value={rule}
            onChange={(e) => setRule(e.target.value)}
            className="h-32"
          />
          <div>
            <div className="text-sm text-[#5f6c86]">
              Need inspiration? Try an example:
            </div>
            <div className="flex gap-2 flex-col mt-2">
              <div
                className="bg-[#f9fafb] text-sm text-[#111827] border border-[#e5e7eb] rounded-md px-2 py-1 w-fit cursor-pointer"
                onClick={() =>
                  setRule("Flag transactions over $1000 from a new device.")
                }
              >
                Flag transactions over $1000 from a new device.
              </div>
              <div
                className="bg-[#f9fafb] text-sm text-[#111827] border border-[#e5e7eb] rounded-md px-2 py-1 w-fit cursor-pointer"
                onClick={() =>
                  setRule(
                    "Block payments if the billing country does not match the IP address country.",
                  )
                }
              >
                Block payments if the billing country does not match the IP
                address country.
              </div>
              <div
                className="bg-[#f9fafb] text-sm text-[#111827] border border-[#e5e7eb] rounded-md px-2 py-1 w-fit cursor-pointer"
                onClick={() =>
                  setRule(
                    "Alert if a user makes more than 5 purchases within an hour.",
                  )
                }
              >
                Alert if a user makes more than 5 purchases within an hour.
              </div>
            </div>
          </div>
          <Button
            className="mt-6 w-fit"
            onClick={generateRule}
            disabled={isLoading}
          >
            Generate Rule
          </Button>
        </div>
      </Card>
    </div>
  );
};

export const ConfigData = ({
  setSelectedConfig,
}: {
  setSelectedConfig: (config: string) => void;
}) => {
  return (
    <div className="p-4 max-w-3xl mx-auto text-left">
      <div className="flex items-center gap-2 mb-8">
        <Button variant={"outline"} onClick={() => setSelectedConfig("")}>
          <ArrowLeftIcon className="w-4 h-4" />
          Back to Rules
        </Button>
      </div>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Bring Your Own Data</CardTitle>
          <div className="text-sm text-gray-500">
            Link external data sources to improve the accuracy of the fraud
            detection system.
          </div>
        </CardHeader>
        <div className="px-6 flex flex-col gap-4">
          <FormText
            label="Data Source Name"
            placeholder="eg., User Activity Log"
          />
          <FormSelect label="Data Source Type">
            <Select>
              <SelectTrigger className="w-[100%]">
                <SelectValue placeholder="Select Data Source Type" />
              </SelectTrigger>
              <SelectContent>
                {dataSources.map((source) => (
                  <SelectItem key={source.value} value={source.value}>
                    {source.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormSelect>

          <FormText
            label="Connection String / ARN"
            placeholder="Enter your connection details"
          />

          <Button className="mt-6 w-fit">Connect API</Button>
        </div>
      </Card>
    </div>
  );
};

const MCP_TRANSPORT_TYPES = [
  { name: "SSE (Server-Sent Events)", value: "sse" },
  { name: "Stdio (Standard I/O)", value: "stdio" },
  { name: "HTTP (Streamable HTTP)", value: "http" },
];

interface MCPDef {
  id: number;
  name: string;
  provider: string;
  transport: string;
  url: string;
  domain: string;
  description: string;
  status: string;
  tools: {
    name: string;
    description: string;
    input: string;
    output: string;
    enabled: boolean;
  }[];
}

const transportBadge: Record<string, string> = {
  SSE: "bg-blue-100 text-blue-700",
  HTTP: "bg-teal-100 text-teal-700",
  Stdio: "bg-gray-100 text-gray-700",
};

export const ConfigMCP = ({
  setSelectedConfig,
}: {
  setSelectedConfig: (config: string) => void;
}) => {
  const [mcpServers, setMcpServers] = useState<MCPDef[]>([]);
  const [loadingMcp, setLoadingMcp] = useState(true);
  const [expandedMcp, setExpandedMcp] = useState<number | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [serverName, setServerName] = useState("");
  const [serverUrl, setServerUrl] = useState("");
  const [transportType, setTransportType] = useState("");
  const [authToken, setAuthToken] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch("http://localhost:8300/mcp-catalog")
      .then((r) => r.json())
      .then((data) => {
        setMcpServers(data);
        if (data.length > 0) setExpandedMcp(data[0].id);
      })
      .catch(() => {})
      .finally(() => setLoadingMcp(false));
  }, []);

  const handleSave = () => {
    setIsLoading(true);
    api
      .post("/external_api", {
        apiName: `[MCP] ${serverName}`,
        apiUrl: serverUrl,
        apiKey: authToken || "mcp-no-auth",
        apiDocUrl: serverUrl,
      })
      .then(() => {
        setShowAddForm(false);
        setServerName("");
        setServerUrl("");
        setTransportType("");
        setAuthToken("");
        toast.success("MCP Server registered successfully");
      })
      .catch((err) => toast.error(err?.response?.data?.message || "Failed"))
      .finally(() => setIsLoading(false));
  };

  const domainBadge = (d: string) =>
    d === "transaction"
      ? "bg-blue-100 text-blue-700"
      : d === "merchant"
        ? "bg-purple-100 text-purple-700"
        : "bg-gray-100 text-gray-700";

  return (
    <div className="p-4 max-w-4xl mx-auto text-left">
      <div className="flex items-center gap-2 mb-6">
        <Button variant={"outline"} onClick={() => setSelectedConfig("")}>
          <ArrowLeftIcon className="w-4 h-4" /> Back to Rules
        </Button>
      </div>

      <div className="text-2xl font-bold text-primary mb-1">
        Available MCP Servers
      </div>
      <div className="text-sm text-gray-500 mb-6">
        MCP servers expose tools for fraud detection — web search, sanctions
        screening, document verification, and more. Click a server to see its
        tools.
      </div>

      {loadingMcp ? (
        <div className="text-center py-12 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin mx-auto" />
        </div>
      ) : (
        <div className="space-y-4">
          {mcpServers.map((m) => (
            <Card
              key={m.id}
              className={`transition-all ${expandedMcp === m.id ? "border-primary/40 shadow-md" : ""}`}
            >
              <CardHeader
                className="cursor-pointer"
                onClick={() =>
                  setExpandedMcp(expandedMcp === m.id ? null : m.id)
                }
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <img src={McpIcon} alt="" className="w-6 h-6" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{m.name}</CardTitle>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {m.provider} • {m.description.slice(0, 70)}...
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${transportBadge[m.transport] || "bg-gray-100 text-gray-700"}`}
                    >
                      {m.transport}
                    </span>
                    <span
                      className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${domainBadge(m.domain)}`}
                    >
                      {m.domain === "transaction"
                        ? "💳 Transaction"
                        : m.domain === "merchant"
                          ? "🏢 Merchant"
                          : "🔄 Both"}
                    </span>
                    <span className="text-[10px] text-green-600 font-medium bg-green-50 rounded-full px-2 py-0.5">
                      {m.tools.filter((t) => t.enabled).length}/{m.tools.length}{" "}
                      tools active
                    </span>
                  </div>
                </div>
              </CardHeader>

              {expandedMcp === m.id && (
                <CardContent className="pt-0">
                  <div className="text-[10px] text-gray-400 font-mono mb-3">
                    {m.url}
                  </div>

                  <div className="text-sm font-semibold text-gray-700 mb-2">
                    Available Tools ({m.tools.length})
                  </div>
                  <div className="space-y-2">
                    {m.tools.map((tool) => (
                      <div
                        key={tool.name}
                        className={`rounded-lg border p-3 ${tool.enabled ? "border-green-200 bg-green-50/30" : "border-gray-200 bg-gray-50/50 opacity-60"}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-2 h-2 rounded-full ${tool.enabled ? "bg-green-500" : "bg-gray-300"}`}
                            />
                            <span className="text-sm font-mono font-semibold text-primary">
                              {tool.name}
                            </span>
                          </div>
                          <span
                            className={`text-[10px] font-medium rounded-full px-2 py-0.5 ${tool.enabled ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}
                          >
                            {tool.enabled ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600 mb-2">
                          {tool.description}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div>
                            <span className="text-gray-400 font-medium">
                              Input:{" "}
                            </span>
                            <span className="text-gray-600 font-mono">
                              {tool.input}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 font-medium">
                              Output:{" "}
                            </span>
                            <span className="text-gray-600 font-mono">
                              {tool.output}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Add new MCP server */}
      <div className="mt-6">
        {!showAddForm ? (
          <Button
            variant="outline"
            onClick={() => setShowAddForm(true)}
            className="w-full"
          >
            <Plus className="w-4 h-4 mr-2" /> Register New MCP Server
          </Button>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Register New MCP Server
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <FormText
                label="Server Name"
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                placeholder="eg., Custom Compliance MCP"
              />
              <FormText
                label="Server URL"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="eg., https://mcp.provider.com/sse"
              />
              <div className="flex flex-col gap-1">
                <div className="text-sm text-[#0a0a0a] font-medium">
                  Transport Type
                </div>
                <Select value={transportType} onValueChange={setTransportType}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Transport" />
                  </SelectTrigger>
                  <SelectContent>
                    {MCP_TRANSPORT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <FormText
                label="Auth Token (Optional)"
                value={authToken}
                onChange={(e) => setAuthToken(e.target.value)}
                placeholder="Bearer token or API key"
              />
              <div className="flex gap-2 mt-2">
                <Button
                  onClick={handleSave}
                  disabled={isLoading || !serverName || !serverUrl}
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  ) : null}{" "}
                  Register Server
                </Button>
                <Button variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

interface FormSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
}

interface FormTextProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  placeholder: string;
}

interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  placeholder: string;
}

const FormText = ({ label, placeholder, ...props }: FormTextProps) => {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-sm text-[#0a0a0a] font-medium">{label}</div>

      <Input placeholder={placeholder} className="w-full" {...props} />
    </div>
  );
};

const FormTextarea = ({ label, placeholder, ...props }: FormTextareaProps) => {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-sm text-[#0a0a0a] font-medium">{label}</div>

      <Textarea placeholder={placeholder} className="w-full" {...props} />
    </div>
  );
};

const FormSelect = ({ label, children }: FormSelectProps) => {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-sm text-[#0a0a0a] font-medium">{label}</div>
      {children}
    </div>
  );
};

const dataSources = [
  {
    name: "PostgreSQL",
    value: "postgresql",
  },
  {
    name: "MySQL",
    value: "mysql",
  },
  {
    name: "MongoDB",
    value: "mongodb",
  },
  {
    name: "Amazon S3 Bucket",
    value: "s3",
  },
  {
    name: "Google BigQuery",
    value: "bigquery",
  },
];

type RuleDomain = "transaction" | "merchant";

const MERCHANT_COLUMNS = [
  { name: "registration_no", type: "string" },
  { name: "company_name", type: "string" },
  { name: "business_status", type: "string" },
  { name: "paid_up_capital", type: "number" },
  { name: "annual_revenue", type: "number" },
  { name: "company_age_years", type: "number" },
  { name: "average_monthly_balance", type: "number" },
  { name: "monthly_revenue_avg", type: "number" },
  { name: "cash_deposit_ratio", type: "number" },
  { name: "negative_balance_incidents", type: "number" },
  { name: "irregular_transactions", type: "number" },
  { name: "round_amount_pct", type: "number" },
  { name: "sudden_balance_spike", type: "string" },
  { name: "quorum_met", type: "string" },
  { name: "all_signatures_present", type: "string" },
  { name: "sanctions_status", type: "string" },
  { name: "criminal_record", type: "string" },
  { name: "is_bankrupt", type: "string" },
  { name: "photo_match_confidence", type: "number" },
  { name: "reputation_score", type: "number" },
];

const DOMAIN_CONFIG: Record<
  RuleDomain,
  {
    label: string;
    icon: string;
    description: string;
    columns: { name: string; type: string }[];
    aggregationKey: string;
    models: string[];
    apis: string[];
    mcpTools: string[];
  }
> = {
  transaction: {
    label: "Credit Card Transaction",
    icon: "💳",
    description: "Rules for real-time transaction fraud detection",
    columns: [], // will use TRANSACTION_COLUMNS below
    aggregationKey: "cc_num",
    models: ["XGBoost Fraud Detector"],
    apis: ["Device Intelligence", "IP Reputation"],
    mcpTools: ["Identity Verification", "Sanctions Screening"],
  },
  merchant: {
    label: "Merchant Onboarding",
    icon: "🏢",
    description: "Rules for merchant registration compliance verification",
    columns: MERCHANT_COLUMNS,
    aggregationKey: "registration_no",
    models: ["XGBoost Fraud Detector"],
    apis: ["SSM Registry Verification"],
    mcpTools: ["Web Search - Company Reputation", "Sanctions & PEP Screening"],
  },
};

const TRANSACTION_COLUMNS = [
  {
    name: "trans_date_trans_time",
    type: "Date",
  },
  {
    name: "cc_num",
    type: "string",
  },
  {
    name: "merchant",
    type: "string",
  },
  {
    name: "category",
    type: "string",
  },
  {
    name: "amt",
    type: "number",
  },
  {
    name: "first",
    type: "string",
  },
  {
    name: "last",
    type: "string",
  },
  {
    name: "gender",
    type: "string",
  },
  {
    name: "street",
    type: "string",
  },
  {
    name: "city",
    type: "string",
  },
  {
    name: "state",
    type: "string",
  },
  {
    name: "zip",
    type: "number",
  },
  {
    name: "lat",
    type: "number",
  },
  {
    name: "long",
    type: "number",
  },
  {
    name: "city_pop",
    type: "number",
  },
  {
    name: "job",
    type: "string",
  },
  {
    name: "dob",
    type: "Date",
  },
  {
    name: "trans_num",
    type: "string",
  },
  {
    name: "unix_time",
    type: "number",
  },
  {
    name: "merch_lat",
    type: "number",
  },
  {
    name: "merch_long",
    type: "number",
  },
  {
    name: "merch_zipcode",
    type: "number",
  },
  {
    name: "id",
    type: "number",
  },
  {
    name: "fraud_level",
    type: "string",
  },
];

// Set transaction columns reference
DOMAIN_CONFIG.transaction.columns = TRANSACTION_COLUMNS;

// =========================
// Types
// =========================
type LogicOp = "AND" | "OR";

export type LogicLeaf = {
  field: string;
  value: unknown;
  operator: string;
  uid?: string;
  type: string;
  model_id?: number;
  des?: string;
};

export type LogicBranch = { AND: LogicNode[] } | { OR: LogicNode[] };
export type LogicNode = LogicLeaf | LogicBranch;
type MaybeNode = LogicNode | null;

const normalizeOp = (op?: string): LogicOp | null => {
  if (!op) return null;
  const up = op.trim().toUpperCase();
  return up === "AND" || up === "OR" ? (up as LogicOp) : null;
};

const buildGroup = (group: RuleParams): MaybeNode => {
  const condition = normalizeOp(group?.data?.condition) ?? "AND";
  const rules = Array.isArray(group?.data?.rules) ? group.data.rules : [];
  if (rules.length === 0) return null;
  if (rules.length === 1) {
    const r = rules[0];
    return {
      field: r.field,
      value:
        CONVERTCONDITION[r.operator as keyof typeof CONVERTCONDITION] ===
          "MORE_AND_EQUAL" ||
        CONVERTCONDITION[r.operator as keyof typeof CONVERTCONDITION] ===
          "LESS_AND_EQUAL" ||
        CONVERTCONDITION[r.operator as keyof typeof CONVERTCONDITION] ===
          "EQUAL"
          ? +(r.value || 0)
          : r.value,
      operator: CONVERTCONDITION[r.operator as keyof typeof CONVERTCONDITION],
      uid: r.uid,
      type: r.type,
      model_id: r.model_id ? +r.model_id : undefined,
      des: r.des || "",
    };
  }
  return {
    [condition]: rules.map((r) => ({
      field: r.field,
      value:
        CONVERTCONDITION[r.operator as keyof typeof CONVERTCONDITION] ===
          "MORE_AND_EQUAL" ||
        CONVERTCONDITION[r.operator as keyof typeof CONVERTCONDITION] ===
          "LESS_AND_EQUAL"
          ? +(r.value || 0)
          : r.value,
      operator: CONVERTCONDITION[r.operator as keyof typeof CONVERTCONDITION],
      uid: r.uid,
      type: r.type,
      model_id: r.model_id ? +r.model_id : "",
      des: r.des || "",
    })),
  } as LogicBranch;
};

const combine = (left: MaybeNode, right: MaybeNode, op: LogicOp): MaybeNode => {
  if (!left) return right;
  if (!right) return left;
  return { [op]: [left, right] } as LogicBranch; // luôn lồng, không flatten
};

/**
 * Gộp theo: (0 nextCond(0) 1) nextCond(1) 2 nextCond(2) 3 ...
 */
export const toLogicTree = (groups: RuleParams[]): MaybeNode => {
  if (!Array.isArray(groups) || groups.length === 0) return null;

  const built: MaybeNode[] = groups.map(buildGroup).filter(Boolean);
  if (built.length === 0) return null;
  if (built.length === 1) return built[0]!;

  // Khởi tạo bằng ghép 0 với 1 theo nextCondition của phần tử 0
  let acc = combine(
    built[0]!,
    built[1]!,
    normalizeOp(groups[0]?.nextCondition) ?? "AND",
  );

  // Với mỗi i >= 1, ghép acc với (i+1) theo nextCondition của phần tử i
  for (let i = 1; i < built.length - 1; i++) {
    const op = normalizeOp(groups[i]?.nextCondition) ?? "AND";
    acc = combine(acc, built[i + 1]!, op);
  }

  return acc;
};

const CONVERTCONDITION = {
  equals: "EQUAL",
  contains: "LIKE",
  greaterThan: "MORE_AND_EQUAL",
  lessThan: "LESS_AND_EQUAL",
  inList: "IN",
  IS: "IS",
};

// Rule List

function collectTypes(params: any): Set<string> {
  const types = new Set<string>();
  if (!params) return types;
  if (Array.isArray(params)) {
    params.forEach((p) => collectTypes(p).forEach((t) => types.add(t)));
    return types;
  }
  if (params.AND) {
    (params.AND as any[]).forEach((c) =>
      collectTypes(c).forEach((t) => types.add(t)),
    );
  }
  if (params.OR) {
    (params.OR as any[]).forEach((c) =>
      collectTypes(c).forEach((t) => types.add(t)),
    );
  }
  if (params.type) types.add(params.type);
  return types;
}

function countConditions(params: any): number {
  if (!params) return 0;
  if (Array.isArray(params))
    return params.reduce((n, p) => n + countConditions(p), 0);
  if (params.AND)
    return (params.AND as any[]).reduce((n, c) => n + countConditions(c), 0);
  if (params.OR)
    return (params.OR as any[]).reduce((n, c) => n + countConditions(c), 0);
  if (params.field) return 1;
  return 0;
}

const TYPE_BADGE: Record<string, { label: string; cls: string }> = {
  column: { label: "Input", cls: "bg-gray-100 text-gray-700" },
  models: { label: "ML Model", cls: "bg-purple-100 text-purple-700" },
  "third party": { label: "API", cls: "bg-blue-100 text-blue-700" },
  AI: { label: "AI Agent", cls: "bg-amber-100 text-amber-700" },
  mcp: { label: "MCP", cls: "bg-teal-100 text-teal-700" },
};

const RuleList = ({
  rules,
  loading,
  refresh,
}: {
  rules: Rule[];
  loading: boolean;
  refresh: () => void;
}) => {
  const [expanded, setExpanded] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    api
      .delete(`${API_URL.RULE}/${id}`)
      .then(() => {
        refresh();
        toast.success("Rule deleted successfully");
      })
      .catch((err) => {
        console.log(err);
      });
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Existing Rules ({rules.length})</CardTitle>
            <CardDescription>
              Click a rule to view its logic tree. Rules are evaluated in order.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
          </div>
        ) : rules.length === 0 ? (
          <div className="text-center py-8 text-sm text-gray-400">
            No rules found
          </div>
        ) : (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="grid grid-cols-[40px_1fr_200px_80px_60px_40px] gap-0 px-4 py-2 bg-gray-50 text-[11px] font-semibold text-gray-500 border-b">
              <span>#</span>
              <span>Rule Name</span>
              <span>Sources</span>
              <span>Conditions</span>
              <span>ML</span>
              <span></span>
            </div>
            <div className="divide-y divide-gray-100">
              {rules.map((rule, idx) => {
                const types = collectTypes(rule.ruleParams);
                const condCount = countConditions(rule.ruleParams);
                const isOpen = expanded === rule.id;
                return (
                  <div key={rule.id}>
                    <div
                      className={`grid grid-cols-[40px_1fr_200px_80px_60px_40px] gap-0 px-4 py-3 text-sm cursor-pointer transition-colors items-center ${
                        isOpen ? "bg-primary/5" : "hover:bg-gray-50"
                      }`}
                      onClick={() => setExpanded(isOpen ? null : rule.id)}
                    >
                      <span className="text-xs text-gray-400 font-mono">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-medium text-gray-900">
                          {rule.decisionFunctionName}
                        </div>
                        <div className="text-[10px] text-gray-400 mt-0.5">
                          Key: {rule.aggregationField?.field} ={" "}
                          {rule.aggregationField?.value}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {[...types].map((t) => {
                          const badge = TYPE_BADGE[t] || {
                            label: t,
                            cls: "bg-gray-100 text-gray-600",
                          };
                          return (
                            <span
                              key={t}
                              className={`text-[9px] font-semibold rounded-full px-2 py-0.5 ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          );
                        })}
                      </div>
                      <span className="text-xs text-gray-500">
                        {condCount} condition{condCount !== 1 ? "s" : ""}
                      </span>
                      <span>
                        {rule.isUseMlScore ? (
                          <span className="text-[10px] bg-purple-100 text-purple-700 rounded-full px-2 py-0.5 font-semibold">
                            Yes
                          </span>
                        ) : (
                          <span className="text-[10px] text-gray-300">—</span>
                        )}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(rule.id);
                        }}
                      >
                        <Trash className="w-3.5 h-3.5 text-gray-400 hover:text-red-500" />
                      </Button>
                    </div>
                    {isOpen && (
                      <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100">
                        <LogicTree ruleParams={rule.ruleParams} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// ===== Helpers =====
const isBranch = (node: LogicNode): node is LogicBranch =>
  typeof node === "object" &&
  node !== null &&
  !Array.isArray(node) &&
  // là branch khi có key AND/OR và không có "field"
  ("AND" in (node as any) || "OR" in (node as any)) &&
  !("field" in (node as any));

const getOpAndChildren = (
  branch: LogicBranch,
): { op: LogicOp; children: LogicNode[] } => {
  const key = (Object.keys(branch)[0] as LogicOp) || "AND";
  const children = (branch as any)[key] as LogicNode[];
  return { op: key, children };
};

const humanizeOperator = (op: string) => {
  const up = String(op).trim().toUpperCase();
  switch (up) {
    case "EQUAL":
    case "=":
      return "Equal";
    case "LIKE":
      return "Like";
    case "IS":
      return "IS";
    case "GREATER_THAN":
    case "GREATERTHAN":
    case ">":
      return "Greater Than";
    case "LESS_THAN":
    case "LESSTHAN":
    case "<":
      return "Less Than";
    case "MORE_AND_EQUAL":
    case ">=":
      return "Greater Or Equal";
    case "LESS_AND_EQUAL":
    case "<=":
      return "Less Or Equal";
    case "IN":
    case "IN_LIST":
      return "In List";
    case "NOT_IN":
    case "NOT_IN_LIST":
      return "Not In List";
    default:
      return up.charAt(0) + up.slice(1).toLowerCase();
  }
};

// ===== UI atoms =====
const Pill: React.FC<{ label: string }> = ({ label }) => (
  <div className="mx-auto -my-2 z-10 rounded-full bg-indigo-900 text-white text-[10px] px-2 py-0.5 shadow">
    {label}
  </div>
);

const CardRule: React.FC<{
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 shadow-sm">
    {(title || subtitle) && (
      <div className="mb-2">
        {title && (
          <div className="text-sm font-semibold text-neutral-800">{title}</div>
        )}
        {subtitle && <div className="text-xs text-neutral-500">{subtitle}</div>}
      </div>
    )}
    {children}
  </div>
);

const RuleRow: React.FC<{ rule: LogicLeaf }> = ({ rule }) => {
  const renderTitle = () => {
    if (rule.type === "models") {
      return (
        <div className="text-sm text-secondary-foreground">
          <span className="font-semibold">Model:</span> {rule.des}
        </div>
      );
    }
    if (rule.type === "column") {
      return (
        <div className="text-sm text-secondary-foreground">
          <span className="font-semibold">Input Payload:</span> Input Payload
        </div>
      );
    }
    if (rule.type === "third party") {
      return (
        <div className="text-sm text-secondary-foreground">
          <span className="font-semibold">API:</span> Third Party
        </div>
      );
    }
    if (rule.type === "mcp") {
      return (
        <div className="text-sm text-secondary-foreground">
          <span className="font-semibold">MCP:</span> MCP Server Tool
        </div>
      );
    }
    return (
      <div className="text-sm text-secondary-foreground">
        <span className="font-semibold">AI:</span> AI Agent
      </div>
    );
  };
  return (
    <div>
      <div>{renderTitle()}</div>
      <div className="flex items-center gap-2 text-sm mt-2">
        <span className="text-neutral-600 ">
          {rule.type === "models" ? "Model Score" : rule.field}
        </span>
        <span className="text-xs rounded-full bg-neutral-200 px-2 py-0.5">
          {humanizeOperator(rule.operator)}
        </span>
        <span className="text-neutral-800">{String(rule.value)}</span>
      </div>
    </div>
  );
};

// ===== Renderers =====
const BranchCard: React.FC<{ branch: LogicBranch }> = ({ branch }) => {
  const { op, children } = getOpAndChildren(branch);
  return (
    <CardRule>
      <div className="flex flex-col gap-3">
        {children.map((child, idx) => (
          <Fragment key={idx}>
            {idx > 0 && <Pill label={op} />}
            {isBranch(child) ? (
              <BranchCard branch={child} />
            ) : (
              <LeafCard leaf={child as LogicLeaf} />
            )}
          </Fragment>
        ))}
      </div>
    </CardRule>
  );
};

const LeafCard: React.FC<{ leaf: LogicLeaf }> = ({ leaf }) => (
  <Card className="p-4">
    <RuleRow rule={leaf} />
  </Card>
);

// Component gốc – tự detect root operator (AND/OR) từ ruleParams
export const LogicTree: React.FC<{ ruleParams: LogicBranch | LogicNode[] }> = ({
  ruleParams,
}) => {
  let root: LogicBranch;

  if (Array.isArray(ruleParams)) {
    root = { AND: ruleParams as LogicNode[] };
  } else {
    root = ruleParams as LogicBranch;
  }

  const { op, children } = getOpAndChildren(root);
  if (!Array.isArray(children)) {
    return <LeafCard leaf={root as unknown as LogicLeaf} />;
  }

  return (
    <div className="flex flex-col gap-3">
      {children.map((child, idx) => (
        <Fragment key={idx}>
          {idx > 0 && <Pill label={op} />}
          {isBranch(child) ? (
            <BranchCard branch={child} />
          ) : (
            <LeafCard leaf={child as LogicLeaf} />
          )}
        </Fragment>
      ))}
    </div>
  );
};

export default CreateRule;
