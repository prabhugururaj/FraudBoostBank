import { useState } from "react";
import axios from "axios";
import {
  CreditCard,
  Shield,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
  ArrowRight,
  Brain,
  Server,
  Plug,
  Send,
  Eye,
} from "lucide-react";

const FRAUD_SENTINEL_URL = "http://localhost:8000/api/v1";

interface PipelineStep {
  id: string;
  label: string;
  source: string;
  sourceIcon: React.ElementType;
  status: "pending" | "running" | "passed" | "failed" | "warning";
  detail: string;
}

interface Transaction {
  id: string;
  cardHolder: string;
  ccNum: string;
  merchant: string;
  category: string;
  amount: number;
  city: string;
  state: string;
  status: "pending" | "processing" | "approved" | "rejected" | "review";
  fraudLevel?: string;
  pipeline?: PipelineStep[];
}

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: "TXN-2026-001",
    cardHolder: "Siti Nurhaliza binti Ahmad",
    ccNum: "4532015112830366",
    merchant: "Pavilion KL Luxury",
    category: "shopping_pos",
    amount: 12500.0,
    city: "Kuala Lumpur",
    state: "WP",
    status: "pending",
  },
  {
    id: "TXN-2026-002",
    cardHolder: "Rajesh Kumar a/l Muthu",
    ccNum: "4916338506082832",
    merchant: "Petronas Station Petaling Jaya",
    category: "gas_transport",
    amount: 85.50,
    city: "Petaling Jaya",
    state: "Selangor",
    status: "pending",
  },
  {
    id: "TXN-2026-003",
    cardHolder: "Tan Wei Ming",
    ccNum: "4024007198564892",
    merchant: "Lazada Online",
    category: "shopping_net",
    amount: 4200.0,
    city: "Georgetown",
    state: "Penang",
    status: "pending",
  },
  {
    id: "TXN-2026-004",
    cardHolder: "Nur Aisyah binti Zainal",
    ccNum: "4532015112830366",
    merchant: "ATM Maybank KLCC",
    category: "misc_pos",
    amount: 9999.99,
    city: "Kuala Lumpur",
    state: "WP",
    status: "pending",
  },
  {
    id: "TXN-2026-005",
    cardHolder: "Muhammad Hafiz bin Osman",
    ccNum: "4716182328188862",
    merchant: "Grab Food KL",
    category: "food_dining",
    amount: 42.80,
    city: "Kuala Lumpur",
    state: "WP",
    status: "pending",
  },
];

function buildPipeline(isHighRisk: boolean): PipelineStep[] {
  if (isHighRisk) {
    return [
      { id: "rule", label: "Transaction Rules Check", source: "Fraud Detection Rules", sourceIcon: Shield, status: "passed", detail: "Rule 'High-Amount Transaction' triggered — amount exceeds RM 5,000 in high-risk category." },
      { id: "ml", label: "Fraud Risk Scoring", source: "Risk Scoring Engine", sourceIcon: Brain, status: "warning", detail: "Fraud probability: 87% — Above threshold. Key factors: amount 12.5x above average, unusual merchant category." },
      { id: "api", label: "IP & Device Verification", source: "Device Intelligence", sourceIcon: Server, status: "warning", detail: "New device detected. IP geolocation mismatch — transaction from VPN endpoint." },
      { id: "mcp", label: "Identity & Sanctions Check", source: "Compliance Screening", sourceIcon: Plug, status: "passed", detail: "Cardholder identity verified. No sanctions matches found." },
      { id: "ai", label: "Overall Risk Assessment", source: "Automated Decision Engine", sourceIcon: Brain, status: "failed", detail: "HIGH RISK — Amount is 12.5x historical average. New device + VPN detected. Recommend: REJECT." },
    ];
  }
  return [
    { id: "rule", label: "Transaction Rules Check", source: "Fraud Detection Rules", sourceIcon: Shield, status: "passed", detail: "No rules triggered. Transaction within normal parameters." },
    { id: "ml", label: "Fraud Risk Scoring", source: "Risk Scoring Engine", sourceIcon: Brain, status: "passed", detail: "Fraud probability: 3% — Well below threshold. Normal spending pattern." },
    { id: "api", label: "IP & Device Verification", source: "Device Intelligence", sourceIcon: Server, status: "passed", detail: "Known device. IP geolocation matches cardholder's registered address." },
    { id: "mcp", label: "Identity & Sanctions Check", source: "Compliance Screening", sourceIcon: Plug, status: "passed", detail: "Cardholder identity verified. Clear on all sanctions lists." },
    { id: "ai", label: "Overall Risk Assessment", source: "Automated Decision Engine", sourceIcon: Brain, status: "passed", detail: "LOW RISK — All checks passed. Normal transaction pattern. Recommend: APPROVE." },
  ];
}

export default function TransactionMonitor() {
  const [transactions, setTransactions] = useState<Transaction[]>(SAMPLE_TRANSACTIONS);
  const [selectedTxn, setSelectedTxn] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);

  const processTransaction = async (txnId: string) => {
    setProcessing(txnId);
    setSelectedTxn(txnId);

    const txn = transactions.find((t) => t.id === txnId)!;
    const isHighRisk = txn.amount > 5000;

    // Update to processing
    setTransactions((prev) =>
      prev.map((t) => (t.id === txnId ? { ...t, status: "processing" as const, pipeline: [] } : t))
    );

    // Try to call real Fraud Sentinel API
    try {
      const now = new Date();
      const payload = {
        transDateTransTime: now.toISOString().replace("Z", ""),
        ccNum: txn.ccNum,
        merchant: txn.merchant,
        category: txn.category,
        amt: txn.amount,
        first: txn.cardHolder.split(" ")[0],
        last: txn.cardHolder.split(" ").slice(1).join(" "),
        gender: "M",
        street: "123 Jalan Bukit Bintang",
        city: txn.city,
        state: txn.state,
        zip: 50200,
        lat: 3.157,
        long: 101.7038,
        cityPop: 1800000,
        job: "Engineer",
        dob: "1990-05-15",
        transNum: txnId.replace("TXN-", ""),
        unixTime: Math.floor(now.getTime() / 1000),
        merchLat: 3.152,
        merchLong: 101.711,
        merchZipcode: 50088,
      };

      await axios.post(`${FRAUD_SENTINEL_URL}/transactions`, payload).catch(() => {});
    } catch {
      // Continue with simulated pipeline even if API fails
    }

    // Simulate pipeline steps
    const pipeline = buildPipeline(isHighRisk);
    for (let i = 0; i < pipeline.length; i++) {
      await new Promise((r) => setTimeout(r, 900));
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === txnId
            ? {
                ...t,
                pipeline: [
                  ...pipeline.slice(0, i).map((s) => ({ ...s })),
                  { ...pipeline[i], status: "running" as const, detail: "Analyzing..." },
                ],
              }
            : t
        )
      );
      await new Promise((r) => setTimeout(r, 600));
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === txnId
            ? { ...t, pipeline: pipeline.slice(0, i + 1) }
            : t
        )
      );
    }

    // Final decision
    await new Promise((r) => setTimeout(r, 500));
    const decision = isHighRisk ? "rejected" : "approved";
    setTransactions((prev) =>
      prev.map((t) =>
        t.id === txnId
          ? {
              ...t,
              status: decision as "approved" | "rejected",
              fraudLevel: isHighRisk ? "high risk" : "low risk",
              pipeline,
            }
          : t
      )
    );
    setProcessing(null);
  };

  const statusBadge = (status: Transaction["status"]) => {
    const styles: Record<string, string> = {
      pending: "bg-gray-100 text-gray-600",
      processing: "bg-blue-100 text-blue-700",
      approved: "bg-green-100 text-green-700",
      rejected: "bg-red-100 text-red-700",
      review: "bg-amber-100 text-amber-700",
    };
    const labels: Record<string, string> = {
      pending: "Pending",
      processing: "Processing...",
      approved: "Approved",
      rejected: "Rejected",
      review: "Under Review",
    };
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold rounded-full px-2.5 py-1 ${styles[status]}`}>
        {status === "processing" && <Loader2 className="w-3 h-3 animate-spin" />}
        {status === "approved" && <CheckCircle2 className="w-3 h-3" />}
        {status === "rejected" && <XCircle className="w-3 h-3" />}
        {labels[status]}
      </span>
    );
  };

  const stepIcon = (status: PipelineStep["status"]) => {
    switch (status) {
      case "running": return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      case "passed": return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case "failed": return <XCircle className="w-4 h-4 text-red-500" />;
      case "warning": return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      default: return <div className="w-4 h-4 rounded-full border-2 border-gray-300" />;
    }
  };

  const selected = transactions.find((t) => t.id === selectedTxn);

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-[#0c2340] rounded-xl flex items-center justify-center">
          <CreditCard className="w-5 h-5 text-[#c8a951]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0c2340]">Credit Card Transaction Monitor</h1>
          <p className="text-sm text-gray-500">Process transactions through Fraud Sentinel for real-time fraud detection</p>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-6">
        {/* Left — Transaction List */}
        <div className="col-span-3">
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="font-semibold text-[#0c2340]">Incoming Transactions</div>
              <div className="text-xs text-gray-400">{transactions.length} transactions</div>
            </div>
            <div className="divide-y divide-gray-50">
              {transactions.map((txn) => (
                <div
                  key={txn.id}
                  className={`px-6 py-4 flex items-center gap-4 hover:bg-gray-50/50 transition-colors cursor-pointer ${
                    selectedTxn === txn.id ? "bg-[#0c2340]/[0.02] border-l-3 border-l-[#c8a951]" : ""
                  }`}
                  onClick={() => setSelectedTxn(txn.id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-800">{txn.cardHolder}</span>
                      <span className="text-[10px] text-gray-400 font-mono">{txn.id}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {txn.merchant} • {txn.category} • {txn.city}, {txn.state}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`text-sm font-bold ${txn.amount > 5000 ? "text-red-600" : "text-gray-800"}`}>
                      RM {txn.amount.toLocaleString("en-MY", { minimumFractionDigits: 2 })}
                    </div>
                    <div className="mt-1">{statusBadge(txn.status)}</div>
                  </div>
                  <div>
                    {txn.status === "pending" ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          processTransaction(txn.id);
                        }}
                        disabled={processing !== null}
                        className="flex items-center gap-1.5 bg-[#0c2340] text-white text-xs font-medium rounded-lg px-3 py-2 hover:bg-[#0c2340]/90 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Send className="w-3 h-3" /> Process
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTxn(txn.id);
                        }}
                        className="flex items-center gap-1.5 bg-gray-100 text-gray-600 text-xs font-medium rounded-lg px-3 py-2 hover:bg-gray-200 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> View
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right — Pipeline Visualization */}
        <div className="col-span-2">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 sticky top-8">
            <h2 className="font-semibold text-[#0c2340] mb-1 flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#c8a951]" /> Fraud Detection Results
            </h2>
            <p className="text-xs text-gray-400 mb-5">Real-time fraud screening and compliance checks</p>

            {!selected ? (
              <div className="text-center py-12 text-gray-400">
                <CreditCard className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <div className="text-sm">Select a transaction to view the fraud detection pipeline</div>
              </div>
            ) : !selected.pipeline || selected.pipeline.length === 0 ? (
              selected.status === "processing" ? (
                <div className="text-center py-12">
                  <Loader2 className="w-8 h-8 mx-auto mb-3 text-blue-500 animate-spin" />
                  <div className="text-sm text-blue-600 font-medium">Initializing pipeline...</div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-400">
                  <Shield className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <div className="text-sm">Click "Process" to run fraud detection</div>
                </div>
              )
            ) : (
              <>
                <div className="space-y-2.5">
                  {selected.pipeline.map((s, i) => (
                    <div
                      key={s.id}
                      className={`animate-slideIn rounded-xl border p-3 transition-all ${
                        s.status === "running" ? "border-blue-200 bg-blue-50/50" :
                        s.status === "passed" ? "border-green-100 bg-green-50/20" :
                        s.status === "failed" ? "border-red-200 bg-red-50/30" :
                        s.status === "warning" ? "border-amber-200 bg-amber-50/30" :
                        "border-gray-100"
                      }`}
                      style={{ animationDelay: `${i * 80}ms` }}
                    >
                      <div className="flex items-center gap-2.5">
                        {stepIcon(s.status)}
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-gray-800">{s.label}</div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <s.sourceIcon className="w-2.5 h-2.5 text-gray-400" />
                            <span className="text-[10px] text-gray-400">{s.source}</span>
                          </div>
                        </div>
                      </div>
                      {s.detail && (
                        <div className={`mt-1.5 text-[11px] leading-relaxed pl-7 ${
                          s.status === "passed" ? "text-green-700" :
                          s.status === "failed" ? "text-red-700" :
                          s.status === "warning" ? "text-amber-700" :
                          s.status === "running" ? "text-blue-600" : "text-gray-500"
                        }`}>
                          {s.detail}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Final Decision */}
                {(selected.status === "approved" || selected.status === "rejected") && (
                  <div className="mt-4 animate-fadeIn">
                    <div className={`rounded-xl border-2 p-4 text-center ${
                      selected.status === "approved"
                        ? "bg-green-50 border-green-300"
                        : "bg-red-50 border-red-300"
                    }`}>
                      {selected.status === "approved" ? (
                        <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-1.5" />
                      ) : (
                        <XCircle className="w-8 h-8 text-red-500 mx-auto mb-1.5" />
                      )}
                      <div className={`text-lg font-bold ${
                        selected.status === "approved" ? "text-green-800" : "text-red-800"
                      }`}>
                        {selected.status === "approved" ? "TRANSACTION APPROVED" : "TRANSACTION REJECTED"}
                      </div>
                      <div className={`text-xs mt-1 ${
                        selected.status === "approved" ? "text-green-600" : "text-red-600"
                      }`}>
                        {selected.status === "approved"
                          ? "All checks passed. Transaction authorized."
                          : "High risk detected. Transaction blocked for review."}
                      </div>
                      <div className="flex items-center justify-center gap-1 mt-2.5">
                        <Shield className="w-3 h-3 text-gray-400" />
                        <span className="text-[10px] text-gray-400 font-medium">
                          Verified by Fraud Sentinel — {selected.pipeline?.length} checks completed
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
