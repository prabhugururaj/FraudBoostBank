import { useEffect, useState, useCallback } from "react";
import axios from "axios";

const EXTRACT_API = "http://localhost:8300";

interface VerificationStep {
  step: string;
  status: string;
  detail: string;
  source?: string;
  data?: Record<string, unknown>;
}

interface Verification {
  id: string;
  timestamp: string;
  decision: string;
  company_name: string;
  director_name: string;
  steps: VerificationStep[];
  rule_failures: string[];
  extracted_data: Record<string, Record<string, unknown>>;
  ml_result: Record<string, unknown>;
  ssm_result: Record<string, unknown>;
  mcp_result: Record<string, unknown>;
}

/* ─── helpers ─── */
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

/* ─── FieldsTable ─── */
const FieldsTable = ({ title, data }: { title: string; data: Record<string, unknown> }) => {
  if (!data || Object.keys(data).length === 0) return null;
  const entries = Object.entries(data).filter(
    ([, v]) => v !== null && v !== undefined && v !== ""
  );
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden text-xs">
      <div className="px-3 py-2 bg-gray-50 font-semibold text-gray-700 border-b">
        {title}
      </div>
      <div className="divide-y divide-gray-50 max-h-[300px] overflow-y-auto">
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

/* ═══════════════ MAIN COMPONENT ═══════════════ */
const Verifications = () => {
  const [items, setItems] = useState<Verification[]>([]);
  const [selected, setSelected] = useState<Verification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const resp = await axios.get(`${EXTRACT_API}/verifications`);
      const list: Verification[] = resp.data.items || [];
      setItems(list);
      if (list.length > 0) setSelected(list[0]);
    } catch (e: any) {
      setError(e?.message || "Failed to load");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">
            Merchant Verifications
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Pipeline graph view — Documents → API → ML → MCP → Rules → Decision
          </p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-primary/90 cursor-pointer"
        >
          ↻ Refresh
        </button>
      </div>

      {/* States */}
      {loading && (
        <div className="text-center py-20 text-gray-400">Loading...</div>
      )}
      {error && (
        <div className="text-center py-20 text-red-500">
          Error: {error}.{" "}
          <span className="text-sm">
            Make sure the extract service is running at {EXTRACT_API}
          </span>
        </div>
      )}
      {!loading && !error && items.length === 0 && (
        <div className="text-center py-20 text-gray-400">
          <div className="text-lg font-medium mb-2">No verifications yet</div>
          <div className="text-sm">
            Submit a merchant registration from the{" "}
            <a
              href="http://fraudshield.mybank.sotatek:3002/merchant-registration"
              className="text-primary underline"
              target="_blank"
            >
              MYBank Portal
            </a>{" "}
            to see results here.
          </div>
        </div>
      )}

      {!loading && items.length > 0 && (
        <>
          {/* Verification cards */}
          <div className="flex gap-3 overflow-x-auto pb-4 mb-6">
            {items.map((v) => (
              <div
                key={v.id}
                onClick={() => setSelected(v)}
                className={`shrink-0 rounded-xl border-2 p-4 w-[280px] cursor-pointer transition-all hover:shadow-md ${
                  selected?.id === v.id
                    ? "border-primary bg-primary/5"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-gray-400">
                    #{v.id}
                  </span>
                  <span
                    className={`text-[10px] font-bold rounded-full px-2 py-0.5 border ${decisionBg(
                      v.decision
                    )}`}
                  >
                    {v.decision}
                  </span>
                </div>
                <div className="font-semibold text-sm truncate">
                  {v.company_name}
                </div>
                <div className="text-xs text-gray-500 truncate">
                  {v.director_name}
                </div>
                <div className="text-[10px] text-gray-400 mt-1">
                  {new Date(v.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          {/* Selected verification — Graph + Data */}
          {selected && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              {/* Title bar */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold">{selected.company_name}</h2>
                  <p className="text-sm text-gray-500">
                    Director: {selected.director_name} •{" "}
                    {new Date(selected.timestamp).toLocaleString()}
                  </p>
                </div>
                <div
                  className={`text-lg font-bold rounded-xl border-2 px-5 py-2 ${decisionBg(
                    selected.decision
                  )}`}
                >
                  {selected.decision}
                </div>
              </div>

              {/* ── PIPELINE GRAPH ── */}
              <div className="overflow-x-auto pb-4">
                <div className="flex items-stretch gap-0 min-w-max">
                  {/* Source node */}
                  <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-4 w-[180px] flex flex-col">
                    <div className="font-semibold text-sm text-primary mb-1">
                      📄 MYBank Portal
                    </div>
                    <div className="text-[10px] text-gray-500 mb-2">
                      PDF Document Upload
                    </div>
                    <div className="text-[11px] text-gray-600 space-y-0.5 mt-auto">
                      <div>• SSM Certificate</div>
                      <div>• Bank Statement</div>
                      <div>• MyKad / IC</div>
                      <div>• Tax ID (LHDN)</div>
                    </div>
                  </div>

                  {/* Arrow */}
                  <div className="flex items-center px-1 text-gray-300 text-xl self-center">
                    →
                  </div>

                  {/* Pipeline step nodes */}
                  {selected.steps.map((step, i) => (
                    <div key={i} className="flex items-center gap-0">
                      <div
                        className={`rounded-xl border-2 p-4 w-[200px] flex flex-col ${statusBg(
                          step.status
                        )}`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <div
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusDot(
                              step.status
                            )}`}
                          />
                          <span className="font-semibold text-xs">
                            {step.step}
                          </span>
                        </div>
                        {step.source && (
                          <div className="text-[10px] text-gray-500 mb-1">
                            {step.source}
                          </div>
                        )}
                        <div className="text-[11px] leading-relaxed opacity-80 mt-auto">
                          {step.detail.length > 120
                            ? step.detail.slice(0, 120) + "..."
                            : step.detail}
                        </div>
                      </div>
                      {i < selected.steps.length - 1 && (
                        <div className="flex items-center px-1 text-gray-300 text-xl self-center">
                          →
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Arrow to decision */}
                  <div className="flex items-center px-1 text-gray-300 text-xl self-center">
                    →
                  </div>

                  {/* Decision node */}
                  <div
                    className={`rounded-xl border-2 p-4 w-[160px] flex flex-col items-center justify-center text-center ${decisionBg(
                      selected.decision
                    )}`}
                  >
                    <div className="text-3xl mb-1">
                      {selected.decision === "APPROVED"
                        ? "✅"
                        : selected.decision === "REJECTED"
                        ? "❌"
                        : "⚠️"}
                    </div>
                    <div className="font-bold text-base">
                      {selected.decision}
                    </div>
                  </div>
                </div>
              </div>

              {/* Rule failures */}
              {selected.rule_failures.length > 0 && (
                <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-4">
                  <div className="font-semibold text-sm text-red-800 mb-2">
                    ❌ Rule Failures ({selected.rule_failures.length})
                  </div>
                  <ul className="text-xs text-red-700 space-y-1">
                    {selected.rule_failures.map((f, i) => (
                      <li key={i}>• {f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted data grids */}
              <div className="mt-6 grid grid-cols-4 gap-4">
                <FieldsTable
                  title="📄 SSM Certificate"
                  data={selected.extracted_data?.ssm || {}}
                />
                <FieldsTable
                  title="🏦 Bank Statement"
                  data={selected.extracted_data?.bank_statement || {}}
                />
                <FieldsTable
                  title="🪪 MyKad / Director"
                  data={selected.extracted_data?.mykad || {}}
                />
                <FieldsTable
                  title="🧾 Tax ID (LHDN)"
                  data={selected.extracted_data?.tax_id || {}}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Verifications;
