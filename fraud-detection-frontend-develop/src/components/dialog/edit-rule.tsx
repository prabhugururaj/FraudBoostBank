/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import Editor from "react-simple-code-editor";
import { useForm } from "react-hook-form";
import Prism from "prismjs";
import "prismjs/themes/prism.css"; // hoặc theme khác

import {
  Dialog,
  // DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input, Textarea } from "../ui/input";
import { CalendarIcon, CheckIcon, PencilIcon } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";
import { Switch } from "../ui/switch";
import useFetch from "@/hook/use-fetch";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "../ui/form";
import { FormLabel } from "../ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Popover, PopoverContent } from "../ui/popover";
import { PopoverTrigger } from "../ui/popover";
import { cn } from "@/lib/utils";
import { Calendar } from "../ui/calendar";
import moment from "moment";
import api from "@/ultils/axios";
import { API_URL, jsonToRuleString, ML_API_URL } from "@/ultils/constants";
import Tooltip from "../common/tooltip";
import useMLFetch from "@/hook/use-ml-fetch";
import type { Model } from "./setting";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { toast } from "sonner";

const highlight = (code: string) =>
  Prism.highlight(code, Prism.languages.rule, "rule");

const schema = z.object({
  ruleTags: z.string(),
  description: z.string().min(1),
  decisionFunctionName: z.string().min(1),
  isUseMlScore: z.boolean(),
  instruction: z.string(),
  timeFrameDays: z.string(),
  timeFrameHours: z.string(),
  timeFrameMinutes: z.string(),
  startDate: z.date(),
  endDate: z.date(),
  aggregationField: z.object({
    field: z.string(),
    value: z.union([z.string(), z.number(), z.boolean()]).optional(),
  }),
});

const defaultValues = {
  ruleTags: "",
  description: "",
  decisionFunctionName: "",
  isUseMlScore: false,
  instruction: "",
  timeFrameDays: "",
  timeFrameHours: "",
  timeFrameMinutes: "",
  startDate: new Date(),
  endDate: new Date(),
  aggregationField: {
    field: "",
    value: "",
  },
};

const EditRule = ({ refresh, rule }: { refresh: () => void; rule: Rule }) => {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const [open, setOpen] = useState(false);
  const [isValidRule, setIsValidRule] = useState(false);
  const [checkRuleLoading, setCheckRuleLoading] = useState(false);
  const [checkRuleError, setCheckRuleError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [keywordMapType, setKeywordMapType] = useState<Record<string, string>>(
    {}
  );
  const [modelMapType, setModelMapType] = useState<Record<string, string>>({});
  const [aiMapType] = useState<Record<string, string>>({ AI_agent: "boolean" });
  const [thirdPartyMapType, setThirdPartyMapType] = useState<
    Record<string, string>
  >({});
  const [modelsActive, setModelsActive] = useState<Model[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ThirdPartyColumns) {
      const map: Record<string, string> = ThirdPartyColumns.reduce(
        (acc, item) => {
          acc[item.name] = item.type;
          return acc;
        },
        {} as Record<string, string>
      );
      setThirdPartyMapType(map);
    }
  }, [ThirdPartyColumns]);

  const { data: tableColumns, loading: loadingTableColumns } = useFetch<
    {
      name: string;
      type: string;
    }[]
  >("/tables/transaction/columns");

  const { data: models, loading: loadingModels } = useMLFetch<{
    models: Model[];
    timestamp: number;
  }>(ML_API_URL.MODELS);

  useEffect(() => {
    if (models) {
      setModelsActive(models.models.filter((item) => item.is_active));
    }
  }, [models]);

  const keyword = (tableColumns || [])?.map((item) => item.name).join("|");
  const model = useMemo(
    () => (modelsActive || [])?.map((item) => item.name).join("|"),
    [modelsActive]
  );
  const AI = "AI_agent";
  const thirdPartyColumns = ThirdPartyColumns.map((item) => item.name).join(
    "|"
  );

  Prism.languages.rule = {
    keyword: new RegExp(
      `\\b(${keyword})\\b |\\b(${model})\\b |\\b(${AI})\\b |\\b(${thirdPartyColumns})\\b `
    ),
    property: /:\w+/,
    boolean: /\b(?:true|false)\b/,
    number: /\b\d+\b/,
    operator: /=|>|<|>=|<=|AND|OR|IF|THEN|ELSE|IN|IS/,
    punctuation: /[(),]/,
  };

  useEffect(() => {
    if (tableColumns) {
      const map: Record<string, string> = tableColumns.reduce((acc, item) => {
        acc[item.name] = item.type;
        return acc;
      }, {} as Record<string, string>);
      setKeywordMapType(map);
    }
  }, [tableColumns]);

  useEffect(() => {
    if (models) {
      const map: Record<string, string> = models.models.reduce((acc, item) => {
        acc[item.name] = "number";
        return acc;
      }, {} as Record<string, string>);
      setModelMapType(map);
    }
  }, [models]);

  useEffect(() => {
    if (rule) {
      setCode(jsonToRuleString(rule.ruleParams || {}));

      form.reset({
        ruleTags: rule.ruleTags[0],
        description: rule.description,
        decisionFunctionName: rule.decisionFunctionName,
        isUseMlScore: rule.isUseMlScore,
        instruction: rule.instruction,
        timeFrameDays: rule.timeFrameDays?.toString() || "",
        timeFrameHours: rule.timeFrameHours?.toString() || "",
        timeFrameMinutes: rule.timeFrameMinutes?.toString() || "",
        startDate: rule.startDate ? new Date(rule.startDate) : new Date(),
        endDate: rule.endDate ? new Date(rule.endDate) : new Date(),
        aggregationField: {
          field: rule.aggregationField.field,
          value: rule.aggregationField.value,
        },
      });
      setErrors([]);
    }
  }, [rule]);

  function validateRuleType(ruleText: string) {
    const errors: string[] = [];
    const seenErrors = new Set<string>();

    // Kiểm tra ngoặc mở/đóng
    const openParens = (ruleText.match(/\(/g) || []).length;
    const closeParens = (ruleText.match(/\)/g) || []).length;
    if (openParens !== closeParens) {
      errors.push("Unbalanced parentheses");
    }

    // Không được bắt đầu/kết thúc bằng AND/OR
    if (/^\s*(AND|OR)\b/i.test(ruleText)) {
      errors.push("Rule cannot start with AND/OR");
    }
    if (/\b(AND|OR)\s*$/i.test(ruleText)) {
      errors.push("Rule cannot end with AND/OR");
    }

    // Tách tokens bởi AND/OR
    const tokens = ruleText
      .split(/(\bAND\b|\bOR\b)/i)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const logicOpPattern = /^(AND|OR)$/i;
    const exprPattern =
      /^\(?\s*(\S+)\s*(>=|<=|!=|=|<|>|LIKE|IS)\s*(['"]?.+?['"]?)\s*\)?$/i;
    const inExprPattern = /^\(?\s*(\S+)\s+IN\s+\((.+?)\)\s*\)?$/i;

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      if (logicOpPattern.test(token)) {
        if (
          i === 0 ||
          i === tokens.length - 1 ||
          logicOpPattern.test(tokens[i + 1])
        ) {
          const msg = `Invalid placement of logical operator: "${token}"`;
          if (!seenErrors.has(msg)) {
            errors.push(msg);
            seenErrors.add(msg);
          }
        }
        continue;
      }

      const inMatch = token.match(inExprPattern);
      if (inMatch) {
        const [, key, rawList] = inMatch;
        const expectedType =
          keywordMapType[key] ||
          modelMapType[key] ||
          aiMapType[key] ||
          thirdPartyMapType[key];

        if (!expectedType) {
          const msg = `Unknown keyword: ${key}`;
          if (!seenErrors.has(msg)) {
            errors.push(msg);
            seenErrors.add(msg);
          }
          continue;
        }

        const items = rawList
          .split(",")
          .map((v) => v.trim().replace(/^['"]|['"]$/g, ""));

        for (const item of items) {
          if (expectedType === "number" && isNaN(Number(item))) {
            const msg = `Type mismatch: ${key} expects numbers in IN list but got "${item}"`;
            if (!seenErrors.has(msg)) {
              errors.push(msg);
              seenErrors.add(msg);
            }
          }
          if (
            expectedType === "string" &&
            !/^\\".*\\"$/.test(`\\"${item}\\"`)
          ) {
            const msg = `Type mismatch: ${key} expects strings in IN list but got unquoted "${item}"`;
            if (!seenErrors.has(msg)) {
              errors.push(msg);
              seenErrors.add(msg);
            }
          }
          if (
            expectedType === "boolean" &&
            item !== "true" &&
            item !== "false"
          ) {
            const msg = `Type mismatch: ${key} expects booleans in IN list but got "${item}"`;
            if (!seenErrors.has(msg)) {
              errors.push(msg);
              seenErrors.add(msg);
            }
          }
        }

        continue;
      }

      const match = token.match(exprPattern);
      if (!match) {
        const msg = `Invalid expression: "${token}"`;
        if (!seenErrors.has(msg)) {
          errors.push(msg);
          seenErrors.add(msg);
        }
        continue;
      }

      const [, key, operator, rawValue] = match;
      const expectedType =
        keywordMapType[key] ||
        modelMapType[key] ||
        aiMapType[key] ||
        thirdPartyMapType[key];

      if (!expectedType) {
        const msg = `Unknown keyword: ${key}`;
        if (!seenErrors.has(msg)) {
          errors.push(msg);
          seenErrors.add(msg);
        }
        continue;
      }

      const value = rawValue.replace(/^['"]|['"]$/g, "").trim();

      if (operator.toUpperCase() === "IS") {
        const lower = value.toLowerCase();
        if (expectedType !== "boolean") {
          const msg = `Operator IS only valid for boolean type, but got ${expectedType} for "${key}"`;
          if (!seenErrors.has(msg)) {
            errors.push(msg);
            seenErrors.add(msg);
          }
        } else if (lower !== "true" && lower !== "false") {
          const msg = `Boolean field "${key}" with IS must be true or false, got "${value}"`;
          if (!seenErrors.has(msg)) {
            errors.push(msg);
            seenErrors.add(msg);
          }
        }
        continue;
      }

      if (expectedType === "number" && isNaN(Number(value))) {
        const msg = `Type mismatch: ${key} expects a number but got "${value}"`;
        if (!seenErrors.has(msg)) {
          errors.push(msg);
          seenErrors.add(msg);
        }
      }

      if (expectedType === "string" && !/^['"].*['"]$/.test(rawValue)) {
        const msg = `Type mismatch: ${key} expects a string but got unquoted value "${value}"`;
        if (!seenErrors.has(msg)) {
          errors.push(msg);
          seenErrors.add(msg);
        }
      }

      if (operator.toUpperCase() === "LIKE" && expectedType !== "string") {
        const msg = `Operator LIKE can only be used with strings. Got: ${key} (${expectedType})`;
        if (!seenErrors.has(msg)) {
          errors.push(msg);
          seenErrors.add(msg);
        }
      }
    }

    setErrors(errors);
    return errors;
  }

  useEffect(() => {
    validateRuleType(code);
  }, [code]);

  function onSubmit(values: z.infer<typeof schema>) {
    const ast = parseQuery(code, model, keyword, AI, thirdPartyColumns, {
      ...modelMapType,
      ...keywordMapType,
      ...aiMapType,
      ...thirdPartyMapType,
    });
    setLoading(true);
    api
      .put(`${API_URL.RULE}/${rule?.id}`, {
        ...values,
        ruleTags: [values.ruleTags],
        ruleParams: ast,
      })
      .then(() => {
        refresh();
        setOpen(false);
        toast.success("Rule updated successfully");
      })
      .catch((err) => {
        toast.error(err.response.data.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }

  function checkRule() {
    try {
      const ast = parseQuery(code, model, keyword, AI, thirdPartyColumns, {
        ...modelMapType,
        ...keywordMapType,
        ...aiMapType,
        ...thirdPartyMapType,
      });

      setCheckRuleLoading(true);
      api
        .post(API_URL.CHECK_RULE, {
          ruleParams: ast,
        })
        .then((res) => {
          setCheckRuleLoading(false);
          setIsValidRule(res.data.isRule);
          setCheckRuleError(null);
        })
        .catch((err) => {
          setCheckRuleLoading(false);
          setIsValidRule(false);
          setCheckRuleError(
            err.response.data.detail || err.response.data.message
          );
        });
    } catch (error) {
      setCheckRuleLoading(false);
      setIsValidRule(false);
      setCheckRuleError(
        error instanceof Error ? error.message : "Invalid rule"
      );
      return;
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PencilIcon className="w-4 h-4" />
          Edit Rule
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[1000px]">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <DialogHeader className="mb-4">
              <DialogTitle>Edit Rule</DialogTitle>
            </DialogHeader>

            {(loadingTableColumns || loadingModels) && <div>Loading...</div>}
            {!loadingTableColumns && !loadingModels && (
              <div className="flex gap-4">
                <div className="w-[280px] bg-gray-100 p-2 rounded-md">
                  <div className="text-sm font-bold">Operators & Keywords</div>

                  <Accordion
                    type="single"
                    collapsible
                    className="w-full"
                    defaultValue="column-name"
                  >
                    <AccordionItem value="column-name">
                      <AccordionTrigger>Input Payload</AccordionTrigger>
                      <AccordionContent className="flex flex-col gap-4 text-balance max-h-[300px] overflow-y-auto">
                        {(tableColumns || []).map((item) => (
                          <p
                            className="cursor-pointer hover:text-blue-500"
                            onClick={() => setCode(code + item.name + " ")}
                          >
                            {item.name}{" "}
                            <span className="text-xs text-gray-500">
                              ({item.type})
                            </span>
                          </p>
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="third-party-column-name">
                      <AccordionTrigger>Data Enrichment</AccordionTrigger>
                      <AccordionContent className="flex flex-col gap-4 text-balance max-h-[320px] overflow-y-auto">
                        {(ThirdPartyColumns || []).map((item) => (
                          <p
                            className="cursor-pointer hover:text-blue-500"
                            onClick={() => setCode(code + item.name + " ")}
                          >
                            {item.name}{" "}
                            <span className="text-xs text-gray-500">
                              ({item.type})
                            </span>
                          </p>
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="model-name">
                      <AccordionTrigger>Model Name</AccordionTrigger>
                      <AccordionContent className="flex flex-col gap-4 text-balance max-h-[300px] overflow-y-auto">
                        <div className="text-xs font-bold text-gray-500">
                          ( [model_name] [condition] [threshold] )
                        </div>

                        {(modelsActive || []).map((item) => (
                          <p
                            className="cursor-pointer hover:text-blue-500"
                            onClick={() => setCode(code + item.name + " ")}
                          >
                            {item.name}{" "}
                            <span className="text-xs text-gray-500">
                              (number)
                            </span>
                          </p>
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="AI-agent">
                      <AccordionTrigger>AI Agent</AccordionTrigger>
                      <AccordionContent className="flex flex-col gap-4 text-balance max-h-[300px] overflow-y-auto">
                        <p
                          className="cursor-pointer hover:text-blue-500"
                          onClick={() => setCode(code + AI + " ")}
                        >
                          {AI}{" "}
                          <span className="text-xs text-gray-500">
                            (boolean)
                          </span>
                        </p>
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="operator">
                      <AccordionTrigger>Operator</AccordionTrigger>
                      <AccordionContent className="flex flex-col gap-4 text-balance max-h-[300px] overflow-y-auto">
                        {operators.map((item) => (
                          <p
                            className="cursor-pointer hover:text-blue-500"
                            onClick={() => setCode(code + item.name + " ")}
                          >
                            {item.name}
                          </p>
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </div>
                <div className="grid gap-4 flex-1">
                  <div>
                    <div className="flex gap-4">
                      <FormField
                        control={form.control}
                        name="ruleTags"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel>Rule Tag</FormLabel>
                            <FormControl>
                              <Input placeholder="Rule Tag" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="instruction"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel>Instruction</FormLabel>
                            <FormControl>
                              <Input placeholder="instruction" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="decisionFunctionName"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel>Decision Function Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Decision Function Name"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex gap-4 mt-4">
                      <FormField
                        control={form.control}
                        name="timeFrameDays"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel>Time Frame (Days)</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Time Frame (Days)"
                                {...field}
                                type="number"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="timeFrameHours"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel>Time Frame (Hours)</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Time Frame (Hours)"
                                {...field}
                                type="number"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="timeFrameMinutes"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel>Time Frame (Minutes)</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Time Frame (Minutes)"
                                {...field}
                                type="number"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex gap-4 mt-4">
                      <FormField
                        control={form.control}
                        name="startDate"
                        render={({ field }) => (
                          <FormItem className="flex flex-col flex-1">
                            <FormLabel>Start Date</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant={"outline"}
                                    className={cn(
                                      " pl-3 text-left font-normal",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    {field.value ? (
                                      moment(field.value).format("DD/MM/YYYY")
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent
                                className="w-auto p-0"
                                align="start"
                              >
                                <Calendar
                                  mode="single"
                                  selected={
                                    field.value
                                      ? new Date(field.value)
                                      : undefined
                                  }
                                  onSelect={field.onChange}
                                  // disabled={(date) => date < new Date()}
                                  captionLayout="dropdown"
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endDate"
                        render={({ field }) => (
                          <FormItem className="flex flex-col flex-1">
                            <FormLabel>End Date</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant={"outline"}
                                    className={cn(
                                      "pl-3 text-left font-normal",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    {field.value ? (
                                      moment(field.value).format("DD/MM/YYYY")
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent
                                className="w-auto p-0"
                                align="start"
                              >
                                <Calendar
                                  mode="single"
                                  selected={
                                    field.value
                                      ? new Date(field.value)
                                      : undefined
                                  }
                                  onSelect={field.onChange}
                                  // disabled={(date) => date < new Date()}
                                  captionLayout="dropdown"
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="isUseMlScore"
                        render={({ field }) => (
                          <FormItem className="flex-1 flex flex-col gap-2">
                            <FormLabel>Use ML Score</FormLabel>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="flex gap-4 mt-4">
                      <FormField
                        control={form.control}
                        name="aggregationField.field"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel>Aggregation Field</FormLabel>
                            <FormControl>
                              <Select
                                {...field}
                                onValueChange={(value) => {
                                  field.onChange(value);
                                }}
                              >
                                <SelectTrigger className="flex-1 w-full">
                                  <SelectValue placeholder="Select Table" />
                                </SelectTrigger>
                                <SelectContent>
                                  {[
                                    ...(tableColumns || []),
                                    ...(ThirdPartyColumns || []),
                                  ]?.map((column) => (
                                    <SelectItem
                                      key={column.name}
                                      value={column.name}
                                    >
                                      {column.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="aggregationField.value"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel>Aggregation Field Value</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Value"
                                {...field}
                                value={field.value as string}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem className="mt-4">
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Description"
                              rows={5}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid gap-3">
                    <FormLabel>Rule</FormLabel>
                    <Editor
                      id="rule"
                      name="rule"
                      placeholder="Rule"
                      value={code}
                      onValueChange={(value) => {
                        setCode(value);
                        setIsValidRule(false);
                        setCheckRuleError(null);
                      }}
                      highlight={highlight}
                      padding={10}
                      style={{
                        fontFamily: "monospace",
                        backgroundColor: "transparent",
                        border: "1px solid #ccc",
                        borderRadius: 4,
                        minHeight: 300,
                      }}
                    />
                  </div>
                  {errors.length > 0 && (
                    <div className="text-red-500 text-sm h-10 overflow-y-auto">
                      {errors.map((error, index) => (
                        <p key={index}>{error}</p>
                      ))}
                    </div>
                  )}
                  {checkRuleError && (
                    <div className="text-red-500 text-sm h-10 overflow-y-auto">
                      Error Check Rule: {checkRuleError}
                    </div>
                  )}
                </div>
              </div>
            )}
            <DialogFooter className="flex justify-end gap-2 mt-4">
              <Button
                variant="outline"
                type="button"
                onClick={checkRule}
                disabled={
                  !code || errors.length > 0 || checkRuleLoading || loading
                }
              >
                {checkRuleLoading ? "Checking..." : "Check Rule"}
                {isValidRule && <CheckIcon className="w-4 h-4" />}
              </Button>
              <Tooltip
                content={
                  !isValidRule
                    ? "Please check the rule before submit"
                    : "Submit"
                }
              >
                <Button
                  type="submit"
                  disabled={
                    !code || errors.length > 0 || !isValidRule || loading
                  }
                >
                  {loading ? "Submitting..." : "Submit"}
                </Button>
              </Tooltip>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default EditRule;

const operators = [
  {
    name: "(",
  },
  {
    name: ")",
  },
  {
    name: "=",
  },
  {
    name: ">",
  },
  {
    name: "<",
  },
  {
    name: ">=",
  },
  {
    name: "<=",
  },
  {
    name: "AND",
  },
  {
    name: "OR",
  },
  {
    name: "IS",
  },
  {
    name: "IN",
  },
];

const mappingOperator = {
  "=": "EQUAL",
  ">": "MORE",
  "<": "LESS",
  ">=": "MORE_AND_EQUAL",
  "<=": "LESS_AND_EQUAL",
  "!=": "NOT_EQUAL",
  LIKE: "LIKE",
  ILIKE: "ILIKE",
  AND: "AND",
  OR: "OR",
  IN: "IN",
  NOT_IN: "NOT_IN",
  IS: "IS",
};
function parseQuery(
  query: string,
  modelsStr: string,
  columnsStr: string,
  AI: string,
  thirdParty: string,
  type: Record<string, string>
): any {
  const models = modelsStr.split("|");
  const columns = columnsStr.split("|");

  const tokens = tokenize(query);
  const [ast] = parseTokens(tokens, models, columns, AI, thirdParty, type);
  return ast;
}

function tokenize(query: string): string[] {
  return query
    .replace(/\(/g, " ( ")
    .replace(/\)/g, " ) ")
    .replace(/"/g, "'") // normalize quotes
    .split(/\s+/)
    .filter(Boolean);
}

function parseTokens(
  tokens: string[],
  models: string[],
  columns: string[],
  AI: string,
  thirdParty: string,
  type: Record<string, string>,
  start = 0
): [any, number] {
  const stack: any[] = [];
  let currentOp: string | null = null;

  while (start < tokens.length) {
    const token = tokens[start];

    if (token === "(") {
      const [subExpr, newIndex] = parseTokens(
        tokens,
        models,
        columns,
        AI,
        thirdParty,
        type,
        start + 1
      );
      stack.push(subExpr);
      start = newIndex;
    } else if (token === ")") {
      break;
    } else if (token.toUpperCase() === "AND" || token.toUpperCase() === "OR") {
      currentOp =
        mappingOperator[token.toUpperCase() as keyof typeof mappingOperator];
    } else {
      const field = token;
      const operator = tokens[start + 1].toUpperCase();

      const fieldType = models.includes(field)
        ? "models"
        : columns.includes(field)
        ? "column"
        : field === AI
        ? "AI"
        : thirdParty.includes(field)
        ? "third party"
        : "unknown";

      if (operator === "IN") {
        const values: string[] = [];
        start += 3; // Skip field, IN, and (

        while (tokens[start] !== ")") {
          let val = tokens[start];
          if (val.endsWith(",")) val = val.slice(0, -1);
          if (val.startsWith("'") && val.endsWith("'")) {
            val = val.slice(1, -1);
          }
          values.push(val);
          start++;
        }

        const condition = {
          field,
          operator: mappingOperator[operator],
          value: values,
          type: fieldType,
        };

        stack.push(condition);
      } else {
        let value = tokens[start + 2];

        if (value.startsWith("'") && value.endsWith("'")) {
          value = value.slice(1, -1);
        } else if (!isNaN(Number(value))) {
          value = Number(value).toString();
        }

        const condition = {
          field,
          operator: mappingOperator[operator as keyof typeof mappingOperator],
          value: transformValue(value, type[field]),
          type: fieldType,
        };

        stack.push(condition);
        start += 2;
      }
    }

    start++;
  }

  if (stack.length === 1) return [stack[0], start];

  if (currentOp) {
    return [{ [currentOp]: stack }, start];
  }

  return [stack[0], start];
}

const transformValue = (value: string, type: string) => {
  if (type === "number") {
    return Number(value);
  }
  if (type === "boolean") {
    return value.toLowerCase() === "true";
  }
  if (type === "Date") {
    return new Date(value);
  }
  if (type === "string") {
    return value;
  }
  return value;
};

const ThirdPartyColumns = [
  {
    name: "email.first_seen_days",
    type: "string",
  },
  {
    name: "address.to_name",
    type: "string",
  },
  {
    name: "identity_risk_score",
    type: "number",
  },
  {
    name: "email.valid",
    type: "boolean",
  },
  {
    name: "phone.carrier",
    type: "string",
  },
  {
    name: "ip.last_seen_days",
    type: "string",
  },
  {
    name: "phone.email.first_seen_days",
    type: "string",
  },
  {
    name: "address.validity_level",
    type: "string",
  },
  {
    name: "ip.risk",
    type: "boolean",
  },
  {
    name: "phone.valid",
    type: "boolean",
  },
  {
    name: "phone.country_code",
    type: "number",
  },
  {
    name: "phone.last_seen_days",
    type: "string",
  },
  {
    name: "ip.phone_distance",
    type: "string",
  },
  {
    name: "identity_network_score",
    type: "number",
  },
  {
    name: "ip.address_distance",
    type: "string",
  },
  {
    name: "email.to_name",
    type: "string",
  },
  {
    name: "phone.line_type",
    type: "string",
  },
];
