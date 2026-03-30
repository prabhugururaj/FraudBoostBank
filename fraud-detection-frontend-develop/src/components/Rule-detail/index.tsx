import { ArrowLeftIcon } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Prism from "prismjs";
import "prismjs/themes/prism.css"; // hoặc theme khác

import { API_URL, jsonToRuleString, ROUTES } from "@/ultils/constants";
import useFetch from "@/hook/use-fetch";

import { Card } from "../ui/card";
import moment from "moment";
import EditRule from "../dialog/edit-rule";
import Editor from "react-simple-code-editor";
import { useMemo } from "react";

const highlight = (code: string) =>
  Prism.highlight(code, Prism.languages.rule, "rule");

const RuleDetail = () => {
  const { id } = useParams();

  const { data, loading, error, refresh } = useFetch<Rule>(
    `${API_URL.RULE_DETAIL.replace(":id", id || "")}`
  );

  const { data: tableColumns, loading: loadingTableColumns } = useFetch<
    {
      name: string;
      type: string;
    }[]
  >("/tables/transaction/columns");
  const keyword = useMemo(() => {
    return tableColumns?.map((item) => item.name).join("|");
  }, [tableColumns]);

  Prism.languages.rule = {
    keyword: new RegExp(`\\b(${keyword})\\b`),
    property: /:\w+/,
    boolean: /\b(?:true|false)\b/,
    number: /\b\d+\b/,
    operator: /=|>|<|>=|<=|AND|OR|NOT|IF|THEN|ELSE|IN/,
    punctuation: /[(),]/,
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-8">
        <div className="text-3xl text-left font-bold flex items-center gap-2">
          <Link to={ROUTES.RULES}>
            <ArrowLeftIcon className="w-6 h-6 mr-2" />
          </Link>
          Rule Detail
        </div>
        {data && <EditRule rule={data} refresh={refresh} />}
      </div>

      {error && <div className="text-red-500 text-left ">Error: {error}</div>}

      {!error && (
        <Card className="p-4" loading={loading}>
          <div className="text-lg text-left font-bold">Rule Information</div>

          <div className="flex gap-2">
            <div className="flex-1 flex flex-col gap-2">
              {RuleInformationLeft.map((item) => (
                <div className="flex items-center gap-2">
                  <div className="text-base text-gray-900 text-left font-medium w-[180px]">
                    {item.label}:{" "}
                  </div>
                  <div className="text-base text-gray-500">
                    {item.render
                      ? item.render(data?.[item.key as keyof Rule] || "")
                      : data?.[item.key as keyof Rule]}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex-1 flex flex-col gap-2">
              {RuleInformationRight.map((item) => (
                <div className="flex items-center gap-2">
                  <div className="text-base text-gray-900 text-left font-medium w-[150px]">
                    {item.label}:{" "}
                  </div>
                  <div className="text-base text-gray-500">
                    {item.render
                      ? item.render(data?.[item.key as keyof Rule] || "")
                      : data?.[item.key as keyof Rule]}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
      {!error && !loading && !loadingTableColumns && (
        <Card className=" mt-4 gap-0" loading={loading || loadingTableColumns}>
          <div className="text-lg text-left font-bold px-4">
            Rule Conditions
          </div>
          <div className="px-1">
            <Editor
              id="rule"
              name="rule"
              placeholder="Rule"
              value={jsonToRuleString(data?.ruleParams || {})}
              highlight={highlight}
              padding={10}
              disabled={true}
              onValueChange={() => {}}
              className="text-left text-base"
              style={{
                fontFamily: "monospace",
                padding: 0,
                backgroundColor: "transparent",
                border: "none",
                borderRadius: 0,
                minHeight: 100,
              }}
            />
          </div>
        </Card>
      )}
    </div>
  );
};

export default RuleDetail;

const RuleInformationLeft = [
  {
    label: "Rule Tags",
    key: "ruleTags",
    render: (value: string[]) => {
      if (value.length > 0) {
        return value.join(", ");
      }
      return "-";
    },
  },
  {
    label: "Decision Function Name",
    key: "decisionFunctionName",
  },
  {
    label: "Description",
    key: "description",
  },
  {
    label: "Instruction",
    key: "instruction",
  },
  {
    label: "Is Use ML Score",
    key: "isUseMlScore",
    render: (value: boolean) => {
      return value ? "Yes" : "No";
    },
  },
  {
    label: "Aggregation Field",
    key: "aggregationField",
    render: (value: { field: string; value: string }) => {
      if (value && value.field && value.value) {
        return `${value.field} = ${value.value}`;
      }
      return "-";
    },
  },
];

const RuleInformationRight = [
  {
    label: "Time Frame Days",
    key: "timeFrameDays",
  },
  {
    label: "Time Frame Hours",
    key: "timeFrameHours",
  },
  {
    label: "Time Frame Minutes",
    key: "timeFrameMinutes",
  },
  {
    label: "Start Date",
    key: "startDate",
    render: (value: string) => {
      return moment(value).format("DD/MM/YYYY");
    },
  },
  {
    label: "End Date",
    key: "endDate",
    render: (value: string) => {
      return moment(value).format("DD/MM/YYYY");
    },
  },
];
