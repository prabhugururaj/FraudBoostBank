import { useEffect, useState } from "react";
import moment from "moment";
import axios from "axios";
import {
  ArrowLeftIcon,
  Loader2,
  Building2,
  Shield,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import type { Transaction } from "@/@types/transaction";

import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import type { Column } from "@/components/common/table/table";
import { Tooltip } from "@/components/ui/tooltip";
import Table from "@/components/common/table";
import { API_URL, ROUTES } from "@/ultils/constants";
import { SelectContent, SelectItem } from "@/components/ui/select";
import { Select } from "@/components/ui/select";
import { SelectTrigger } from "@/components/ui/select";
import { SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import useFetch from "@/hook/use-fetch";
import type { ICaseDetail } from "@/@types/case";
import type { User } from "@/@types/user";
import { Input } from "@/components/ui/input";
import api from "@/ultils/axios";
import { toast } from "sonner";

const EXTRACT_API = "http://localhost:8300";

const statusBg = (s: string) =>
  s === "passed"
    ? "border-green-200 bg-green-50"
    : s === "failed"
      ? "border-red-200 bg-red-50"
      : "border-amber-200 bg-amber-50";
const statusDot = (s: string) =>
  s === "passed"
    ? "bg-green-500"
    : s === "failed"
      ? "bg-red-500"
      : "bg-amber-500";
const decisionBg = (d: string) =>
  d === "APPROVED"
    ? "bg-green-100 text-green-800 border-green-300"
    : d === "REJECTED"
      ? "bg-red-100 text-red-800 border-red-300"
      : "bg-amber-100 text-amber-800 border-amber-300";

const FieldsTable = ({
  title,
  data,
}: {
  title: string;
  data: Record<string, unknown>;
}) => {
  if (!data || Object.keys(data).length === 0) return null;
  const entries = Object.entries(data).filter(
    ([, v]) => v !== null && v !== undefined && v !== "",
  );
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden text-xs">
      <div className="px-3 py-2 bg-gray-50 font-semibold text-gray-700 border-b">
        {title}
      </div>
      <div className="divide-y divide-gray-50 max-h-[250px] overflow-y-auto">
        {entries.map(([k, v]) => (
          <div key={k} className="px-3 py-1.5 flex gap-2">
            <span className="text-gray-400 w-[45%] truncate">
              {k.replace(/_/g, " ")}
            </span>
            <span className="text-gray-800 font-medium flex-1 truncate">
              {typeof v === "object" ? JSON.stringify(v) : String(v)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const MerchantVerificationPanel = ({ caseName }: { caseName: string }) => {
  const [verifications, setVerifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => {
    axios
      .get(`${EXTRACT_API}/verifications`)
      .then((r) => {
        const items = r.data.items || [];
        setVerifications(items);
        // Try to match by company name from case name
        const match = items.find((v: any) =>
          caseName?.includes(v.company_name?.split(" ")[0]),
        );
        setSelected(match || items[0] || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [caseName]);

  if (loading)
    return (
      <Card className="p-8 mt-4 text-center text-gray-400">
        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
      </Card>
    );
  if (!selected)
    return (
      <Card className="p-8 mt-4 text-center text-gray-400">
        <Building2 className="w-8 h-8 mx-auto mb-2 opacity-30" />
        <div className="text-sm">
          No verification data available. Run a verification from the{" "}
          <a
            href="http://fraudshield.mybank.sotatek:3002/merchant-registration"
            target="_blank"
            className="text-primary underline"
          >
            MYBank Portal
          </a>
          .
        </div>
      </Card>
    );

  return (
    <div className="mt-4 space-y-4">
      {/* Verification selector if multiple */}
      {verifications.length > 1 && (
        <div className="flex gap-2">
          {verifications.map((v) => (
            <button
              key={v.id}
              onClick={() => setSelected(v)}
              className={`text-sm rounded-lg border px-4 py-2 cursor-pointer transition-all ${selected?.id === v.id ? "border-primary bg-primary/5 font-semibold" : "border-gray-200 hover:bg-gray-50"}`}
            >
              {v.company_name}{" "}
              <span
                className={`text-[10px] ml-1 rounded-full px-2 py-0.5 border ${decisionBg(v.decision)}`}
              >
                {v.decision}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Pipeline Graph */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-lg font-bold">{selected.company_name}</div>
            <div className="text-sm text-gray-500">
              Director: {selected.director_name} •{" "}
              {new Date(selected.timestamp).toLocaleString()}
            </div>
          </div>
          <div
            className={`text-base font-bold rounded-xl border-2 px-5 py-2 ${decisionBg(selected.decision)}`}
          >
            {selected.decision}
          </div>
        </div>

        <div className="overflow-x-auto pb-4">
          <div className="flex items-stretch gap-0 min-w-max">
            <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-4 w-[160px] flex flex-col">
              <div className="font-semibold text-sm text-primary mb-1">
                📄 Documents
              </div>
              <div className="text-[11px] text-gray-600 space-y-0.5 mt-auto">
                <div>• SSM Certificate</div>
                <div>• Bank Statement</div>
                <div>• MyKad / IC</div>
                <div>• Tax ID (LHDN)</div>
              </div>
            </div>
            <div className="flex items-center px-1 text-gray-300 text-xl self-center">
              →
            </div>
            {selected.steps?.map((step: any, i: number) => (
              <div key={i} className="flex items-center gap-0">
                <div
                  className={`rounded-xl border-2 p-3 w-[185px] flex flex-col ${statusBg(step.status)}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div
                      className={`w-2 h-2 rounded-full shrink-0 ${statusDot(step.status)}`}
                    />
                    <span className="font-semibold text-[11px]">
                      {step.step}
                    </span>
                  </div>
                  <div className="text-[10px] leading-relaxed opacity-80 mt-auto">
                    {step.detail?.slice(0, 100)}
                    {step.detail?.length > 100 ? "..." : ""}
                  </div>
                </div>
                {i < (selected.steps?.length || 0) - 1 && (
                  <div className="flex items-center px-1 text-gray-300 text-xl self-center">
                    →
                  </div>
                )}
              </div>
            ))}
            <div className="flex items-center px-1 text-gray-300 text-xl self-center">
              →
            </div>
            <div
              className={`rounded-xl border-2 p-4 w-[140px] flex flex-col items-center justify-center text-center ${decisionBg(selected.decision)}`}
            >
              <div className="text-2xl mb-1">
                {selected.decision === "APPROVED"
                  ? "✅"
                  : selected.decision === "REJECTED"
                    ? "❌"
                    : "⚠️"}
              </div>
              <div className="font-bold">{selected.decision}</div>
            </div>
          </div>
        </div>

        {selected.rule_failures?.length > 0 && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-4">
            <div className="font-semibold text-sm text-red-800 mb-2">
              ❌ Rule Failures ({selected.rule_failures.length})
            </div>
            <ul className="text-xs text-red-700 space-y-1">
              {selected.rule_failures.map((f: string, i: number) => (
                <li key={i}>• {f}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* Extracted Data */}
      {selected.extracted_data && (
        <Card className="p-6">
          <div className="text-lg font-bold mb-4">Extracted Document Data</div>
          <div className="grid grid-cols-4 gap-4">
            <FieldsTable
              title="📄 SSM Certificate"
              data={selected.extracted_data.ssm || {}}
            />
            <FieldsTable
              title="🏦 Bank Statement"
              data={selected.extracted_data.bank_statement || {}}
            />
            <FieldsTable
              title="🪪 MyKad / Director"
              data={selected.extracted_data.mykad || {}}
            />
            <FieldsTable
              title="🧾 Tax ID (LHDN)"
              data={selected.extracted_data.tax_id || {}}
            />
          </div>
        </Card>
      )}
    </div>
  );
};

const CaseDetail = () => {
  const [assignTo, setAssignTo] = useState("");
  const [isEdit, setIsEdit] = useState(false);
  const [caseName, setCaseName] = useState("");
  const [loading, setLoading] = useState(false);
  const { id } = useParams();
  const {
    data: users,
    loading: loadingUsers,
    error: errorUsers,
  } = useFetch<User[]>(`${API_URL.USERS}`);

  const {
    data: caseDetail,
    loading: loadingCaseDetail,
    error: errorCaseDetail,
  } = useFetch<ICaseDetail>(`${API_URL.CASES}/${id}`);

  useEffect(() => {
    setAssignTo(caseDetail?.user?.id.toString() || "");
    setCaseName(caseDetail?.caseName || `#${caseDetail?.id}` || "");
  }, [caseDetail]);

  const columns: Column<Transaction>[] = [
    {
      key: "id",
      title: "ID",
    },
    {
      key: "fullName",
      title: "Name",
    },
    {
      key: "address",
      title: "Address",
      render: (row) => {
        return (
          <Tooltip>
            <div className="truncate">{row.address.slice(0, 10)}...</div>
          </Tooltip>
        );
      },
    },
    {
      key: "creditCardNumber",
      title: "Credit Card Number",
    },
    {
      key: "dateOfBirth",
      title: "Date of Birth",
      render: (row) => {
        const date = new Date(row.dateOfBirth as string);
        return moment(date).format("DD/MM/YYYY");
      },
    },
    {
      key: "amount",
      title: "Amount",
    },
    {
      key: "time",
      title: "Time",
      render: (row) => {
        const date = new Date(row.time as string);
        return moment(date).format("DD/MM/YYYY HH:mm:ss");
      },
    },
    {
      key: "status",
      title: "Status",
      render: (row) => {
        if (row.isFraud) {
          return (
            <Label className="bg-red-500/10 text-red-500 text-center block w-[100px] py-1 px-2 rounded-md text-sm">
              Fraud
            </Label>
          );
        }

        return (
          <Label className="bg-green-500/10 text-green-500 text-center block w-[100px] py-1 px-2 rounded-md text-sm">
            Non Fraud
          </Label>
        );
      },
    },
  ];

  const handleUpdateAssignTo = () => {
    if (isEdit) {
      setLoading(true);
      api
        .put(`${API_URL.CASES}/${id}`, {
          caseName,
          userId: assignTo,
        })
        .then(() => {
          toast.success("Case updated successfully");
          setIsEdit(false);
        })
        .catch((err) => {
          toast.error(err.response.data.message);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setIsEdit(true);
    }
  };

  const renderUI = () => {
    if (loadingCaseDetail || loadingUsers) {
      return (
        <div className="flex justify-center items-center h-full">
          <Loader2 className="w-10 h-10 animate-spin" />
        </div>
      );
    }

    if (errorCaseDetail || errorUsers) {
      return (
        <div className="flex justify-center items-center h-full">
          <div className="text-red-500">Error: {errorCaseDetail}</div>
        </div>
      );
    }

    const isMerchantCase =
      caseDetail?.aggregationField?.field === "registration_no" ||
      caseDetail?.aggregationField?.field === "ic_number";

    return (
      <div>
        <Card className="p-4">
          <div className="text-lg text-left font-bold">Case Information</div>
          {caseDetail?.subject && (
            <div className="mt-2 mb-3 text-sm text-gray-600 bg-gray-50 rounded-lg p-3 border border-gray-200">
              <span className="font-medium text-gray-800">Subject: </span>
              {caseDetail.subject}
            </div>
          )}
          {caseDetail?.rule && (
            <div className="mb-3 border border-blue-200 bg-blue-50/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-semibold text-blue-800">
                  Associated Rule
                </span>
                <span className="text-[10px] bg-blue-100 text-blue-700 rounded-full px-2 py-0.5">
                  #{caseDetail.rule.id}
                </span>
                {caseDetail.rule.isUseMlScore && (
                  <span className="text-[10px] bg-purple-100 text-purple-700 rounded-full px-2 py-0.5">
                    ML Scoring Enabled
                  </span>
                )}
              </div>
              <div className="text-sm font-medium text-blue-900 mb-1">
                {caseDetail.rule.decisionFunctionName}
              </div>
              <details className="text-[11px] text-blue-700">
                <summary className="cursor-pointer hover:text-blue-900 font-medium">
                  View Rule Logic
                </summary>
                <pre className="mt-2 text-[10px] bg-white rounded p-2 overflow-auto max-h-[200px] border border-blue-100 font-mono">
                  {JSON.stringify(caseDetail.rule.ruleParams, null, 2)}
                </pre>
              </details>
            </div>
          )}
          <div className="flex gap-4 items-end">
            <div className="flex-1 flex flex-col gap-2">
              <div className="text-base text-gray-900 text-left font-medium">
                Case Name
              </div>
              <div>
                <Input
                  value={caseName}
                  onChange={(e) => setCaseName(e.target.value)}
                  className="w-full"
                  placeholder="Enter case name"
                  disabled={!isEdit}
                />
              </div>
            </div>
            <div className="flex-1 flex flex-col gap-2">
              <div className="text-base text-gray-900 text-left font-medium">
                Assign to:{" "}
              </div>

              <div className="text-base text-gray-500 flex items-center gap-2 w-full">
                <Select
                  value={assignTo}
                  onValueChange={(value) => {
                    setAssignTo(value);
                  }}
                >
                  <SelectTrigger className="w-full" disabled={!isEdit}>
                    <SelectValue placeholder="Assign to" />
                  </SelectTrigger>
                  <SelectContent>
                    {users?.map((user) => (
                      <SelectItem key={user.id} value={user.id.toString()}>
                        <span className="font-medium text-primary">
                          {user.full_name}
                        </span>{" "}
                        ({user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                className="ml-2 w-[80px]"
                onClick={handleUpdateAssignTo}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isEdit ? (
                  "Save"
                ) : (
                  "Edit"
                )}
              </Button>
            </div>
          </div>
          <div className="flex-1 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="text-base text-gray-900 text-left font-medium w-[180px]">
                Aggregation:{" "}
              </div>
              <div className="text-base text-gray-500">
                {caseDetail?.aggregationField.field} ={" "}
                {caseDetail?.aggregationField.value}
              </div>
            </div>
          </div>
        </Card>
        {!isMerchantCase && (
          <Card className="p-4 mt-4">
            <div className="text-lg text-left font-bold">Transactions</div>
            <Table
              columns={columns}
              data={caseDetail?.transactions || []}
              loading={loadingCaseDetail}
            />
          </Card>
        )}

        {isMerchantCase && (
          <MerchantVerificationPanel caseName={caseDetail?.caseName || ""} />
        )}
      </div>
    );
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-8">
        <div className="text-3xl text-left font-bold flex items-center gap-2">
          <Link to={ROUTES.CASE_MANAGEMENT}>
            <ArrowLeftIcon className="w-6 h-6 mr-2" />
          </Link>
          Case Detail{" "}
        </div>
      </div>
      {renderUI()}
    </div>
  );
};

export default CaseDetail;
