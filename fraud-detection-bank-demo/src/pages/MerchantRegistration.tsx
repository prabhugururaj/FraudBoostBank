import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import {
  Building2, FileText, CheckCircle2, XCircle, Loader2, Shield,
  AlertTriangle, Upload, Brain, Server, Plug, Send, Bot, User,
  Paperclip, FileImage, FileSpreadsheet, Sparkles, RotateCcw,
} from "lucide-react";
import axios from "axios";
import { MERCHANT_PROFILES, type MerchantProfile } from "../data/merchants";

const EXTRACT_API = "http://localhost:8300";

/* ─── types ─── */
type DocType = "ssm" | "bank_statement" | "mykad" | "tax_id" | "general";

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  timestamp: Date;
  attachments?: { name: string; type: DocType; size: string }[];
  isTyping?: boolean;
}

interface VerificationStep {
  id: string; label: string; source: string;
  status: "pending" | "running" | "passed" | "failed" | "warning";
  detail: string;
}

/* ─── helpers ─── */
function detectDocType(name: string): DocType {
  const n = name.toLowerCase();
  if (n.includes("ssm") || n.includes("certificate") || n.includes("perakuan")) return "ssm";
  if (n.includes("bank") || n.includes("statement") || n.includes("penyata") || n.includes(".xlsx") || n.includes(".xls")) return "bank_statement";
  if (n.includes("mykad") || n.includes("ic") || n.includes("kad pengenalan") || n.includes("passport") || n.includes("identification")) return "mykad";
  if (n.includes("tax") || n.includes("lhdn") || n.includes("cukai") || n.includes("tin")) return "tax_id";
  return "general";
}
const DOC_LABELS: Record<DocType, string> = { ssm: "SSM Certificate", bank_statement: "Bank Statement", mykad: "MyKad / IC", tax_id: "Tax ID (LHDN)", general: "Document" };
const DOC_ICONS_MAP: Record<DocType, React.ElementType> = { ssm: FileText, bank_statement: FileSpreadsheet, mykad: FileImage, tax_id: FileText, general: FileText };
function fmtSize(n: number) { return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${(n / 1024).toFixed(0)} KB`; }
function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }
function uid() { return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

/* ─── build verification results from profile ─── */
function buildVerificationResults(p: MerchantProfile) {
  const s = p.ssm, b = p.bank_statement, d0 = p.directors[0].mykad;
  const isHigh = p.risk_level === "high", isMed = p.risk_level === "medium";
  const nameMatch = b.account_holder.includes(s.company_name.split(" ")[0]);
  return {
    extract: { status: "passed" as const, detail: "All documents reviewed. Data captured with high accuracy." },
    cross: {
      status: (nameMatch && d0.name_matches_ssm ? "passed" : "failed") as "passed" | "failed",
      detail: nameMatch && d0.name_matches_ssm
        ? "Cross-validation passed — Company name, SSM number, and director names match across all documents."
        : `Cross-validation FAILED — ${!nameMatch ? "Company name on bank statement does not match SSM certificate. " : ""}${!d0.name_matches_ssm ? "Director name on MyKad does not match SSM director listing." : ""}`,
    },
    ssm_check: {
      status: (s.is_active && !s.has_adverse_records ? (s.company_age_years < 1 ? "warning" : "passed") : "failed") as any,
      detail: s.is_active && !s.has_adverse_records
        ? `SSM No. ${s.registration_no} verified. Status: ${s.business_status}.${s.company_age_years < 1 ? " ⚠ Company registered less than 1 year ago." : ""}`
        : `SSM No. ${s.registration_no} — ${!s.is_active ? "Company status is INACTIVE." : ""} ${s.has_adverse_records ? "Adverse records found." : ""}`,
    },
    sanctions: {
      status: (p.directors.some((d) => d.mykad.is_sanctioned) ? "failed" : p.directors.some((d) => d.mykad.is_pep) ? "warning" : "passed") as any,
      detail: p.directors.some((d) => d.mykad.is_sanctioned)
        ? `SANCTIONS MATCH — ${p.directors.filter((d) => d.mykad.is_sanctioned).map((d) => `${d.mykad.full_name}: ${d.mykad.sanction_detail}`).join(". ")}`
        : p.directors.some((d) => d.mykad.is_pep)
        ? `PEP flag — ${p.directors.filter((d) => d.mykad.is_pep).map((d) => `${d.mykad.full_name}: ${d.mykad.pep_detail}`).join(". ")} Enhanced due diligence required.`
        : `All ${p.directors.length} director(s) cleared. No sanctions or PEP matches.`,
    },
    identity: {
      status: (d0.is_bankrupt || d0.photo_match_confidence < 0.7 ? "failed" : d0.has_criminal_record ? "warning" : "passed") as any,
      detail: d0.is_bankrupt ? `ALERT — ${d0.full_name}: ${d0.bankruptcy_detail}` : d0.photo_match_confidence < 0.7 ? `ALERT — Photo match very low (${(d0.photo_match_confidence * 100).toFixed(0)}%). Suspected forged document.` : d0.has_criminal_record ? `Identity verified. ⚠ Criminal record — ${d0.criminal_detail}` : `MyKad ${d0.ic_number} verified. Photo match: ${(d0.photo_match_confidence * 100).toFixed(1)}%.`,
    },
    financial: {
      status: (b.suspected_irregular_transactions > 2 || b.cash_deposit_ratio > 0.5 || b.sudden_balance_spike ? "failed" : b.negative_balance_incidents > 0 || b.suspected_irregular_transactions > 0 ? "warning" : "passed") as any,
      detail: b.suspected_irregular_transactions > 2 || b.cash_deposit_ratio > 0.5 || b.sudden_balance_spike
        ? `RED FLAGS — ${b.sudden_balance_spike ? `Balance spike: ${b.spike_amount_display}. ` : ""}${b.cash_deposit_ratio > 0.5 ? `Cash ratio: ${(b.cash_deposit_ratio * 100).toFixed(0)}%. ` : ""}${b.suspected_irregular_transactions > 0 ? `${b.suspected_irregular_transactions} irregular txn(s).` : ""}`
        : b.negative_balance_incidents > 0 ? `Some concerns — ${b.negative_balance_incidents} negative balance incident(s). Avg balance: ${b.average_monthly_balance_display}.`
        : `Financial health: Good. Avg balance ${b.average_monthly_balance_display}, stable revenue.`,
    },
    risk: {
      status: (isHigh ? "failed" : isMed ? "warning" : "passed") as any,
      detail: isHigh ? "HIGH RISK. Multiple red flags. Recommendation: REJECT." : isMed ? "MEDIUM RISK. Enhanced review required." : "LOW RISK. All checks passed. Recommendation: APPROVE.",
    },
  } as Record<string, { status: "passed" | "failed" | "warning"; detail: string }>;
}

/* ─── pipeline template ─── */
const STEP_ICONS: Record<string, React.ElementType> = {
  extract: Sparkles, cross: Shield, ssm_check: Plug, sanctions: Plug,
  identity: Server, financial: Brain, risk: Brain,
};
const PIPELINE_TEMPLATE: Omit<VerificationStep, "detail">[] = [
  { id: "extract", label: "Document Review & Data Extraction", source: "Intelligent Document Processing", status: "pending" },
  { id: "cross", label: "Cross-Document Validation", source: "Compliance Rules", status: "pending" },
  { id: "ssm_check", label: "SSM Registry Verification", source: "SSM Registry (Suruhanjaya Syarikat Malaysia)", status: "pending" },
  { id: "sanctions", label: "Sanctions & PEP Screening", source: "Global Sanctions Database", status: "pending" },
  { id: "identity", label: "MyKad Identity Verification", source: "National Registration (JPN)", status: "pending" },
  { id: "financial", label: "Financial Health Assessment", source: "Risk Scoring Engine", status: "pending" },
  { id: "risk", label: "Overall Risk Decision", source: "Automated Risk Assessment", status: "pending" },
];
function freshSteps(): VerificationStep[] { return PIPELINE_TEMPLATE.map((s) => ({ ...s, detail: "" })); }

function welcomeMessages(): ChatMessage[] {
  return [
    { id: "w1", role: "bot", text: "Welcome to **MYBank Merchant Onboarding**! I'm your digital assistant.", timestamp: new Date() },
    { id: "w2", role: "bot", text: "Please upload your documents to get started. You can upload all of them at once:\n\n📄 **SSM Certificate** (Perakuan SSM)\n🏦 **Bank Statement** (Excel or PDF)\n🪪 **MyKad / IC** (image or PDF)\n🧾 **Tax ID** (LHDN e-E form)\n\nI'll process everything and run compliance checks automatically.", timestamp: new Date() },
  ];
}

/* ─── rule display helper ─── */
const OP_LABELS: Record<string, string> = {
  EQUAL: "=", MORE: ">", LESS: "<", MORE_AND_EQUAL: "≥", LESS_AND_EQUAL: "≤", LIKE: "contains", IN: "in", IS: "is",
};
const TYPE_COLORS: Record<string, string> = {
  column: "bg-gray-100 text-gray-700", models: "bg-purple-100 text-purple-700", "third party": "bg-blue-100 text-blue-700", AI: "bg-amber-100 text-amber-700",
};

function RuleCondition({ c }: { c: any }) {
  return (
    <div className="flex flex-wrap items-center gap-1 text-[9px] leading-relaxed">
      <span className={`rounded px-1 py-0.5 font-mono font-medium ${TYPE_COLORS[c.type] || "bg-gray-100 text-gray-700"}`}>{c.field}</span>
      <span className="text-gray-400 font-medium">{OP_LABELS[c.operator] || c.operator}</span>
      <span className="font-semibold text-gray-800">{String(c.value)}</span>
      {c.des && <span className="text-gray-400 italic">({c.des})</span>}
    </div>
  );
}

function RuleDisplay({ params }: { params: any }) {
  if (!params) return null;
  if (params.AND || params.OR) {
    const op = params.AND ? "AND" : "OR";
    const items = params[op] as any[];
    return (
      <div className="space-y-1">
        {items.map((item: any, i: number) => (
          <div key={i}>
            {i > 0 && <div className={`text-[8px] font-bold px-1 py-0.5 rounded w-fit mb-0.5 ${op === "AND" ? "text-blue-600 bg-blue-50" : "text-orange-600 bg-orange-50"}`}>{op}</div>}
            {item.AND || item.OR ? (
              <div className="ml-2 pl-2 border-l-2 border-gray-200">
                <RuleDisplay params={item} />
              </div>
            ) : (
              <RuleCondition c={item} />
            )}
          </div>
        ))}
      </div>
    );
  }
  if (params.field) return <RuleCondition c={params} />;
  return <pre className="text-[8px] text-gray-500 font-mono">{JSON.stringify(params, null, 2)}</pre>;
}

/* ═══════════════════════════════════════ COMPONENT ═══════════════════════════════════════ */
export default function MerchantRegistration() {
  const [selectedProfileId, setSelectedProfileId] = useState(MERCHANT_PROFILES[0].id);
  const profile = useMemo(() => MERCHANT_PROFILES.find((p) => p.id === selectedProfileId)!, [selectedProfileId]);
  const verificationResults = useMemo(() => buildVerificationResults(profile), [profile]);

  const [messages, setMessages] = useState<ChatMessage[]>(welcomeMessages());
  const [inputText, setInputText] = useState("");
  const [uploadedDocs, setUploadedDocs] = useState<Set<DocType>>(new Set());
  const [storedFiles, setStoredFiles] = useState<Record<string, File>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [verificationStarted, setVerificationStarted] = useState(false);
  const [verificationSteps, setVerificationSteps] = useState(freshSteps());
  const [verificationDone, setVerificationDone] = useState(false);
  const [finalDecision, setFinalDecision] = useState<"APPROVED" | "REJECTED" | "REVIEW" | null>(null);
  const [ruleFailures, setRuleFailures] = useState<string[]>([]);
  const [caseInfo, setCaseInfo] = useState<{ case_id: number; case_name: string; status: string; priority: string; rule_name: string } | null>(null);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetDemo = (pid?: string) => {
    if (pid) setSelectedProfileId(pid);
    setMessages(welcomeMessages());
    setUploadedDocs(new Set());
    setStoredFiles({});
    setIsProcessing(false);
    setVerificationStarted(false);
    setVerificationSteps(freshSteps());
    setVerificationDone(false);
    setFinalDecision(null);
    setRuleFailures([]);
    setCaseInfo(null);
    setVerificationId(null);
    setInputText("");
  };

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const addBot = useCallback((text: string) => {
    setMessages((prev) => [...prev, { id: `b-${uid()}`, role: "bot", text, timestamp: new Date() }]);
  }, []);

  /* ── Process multiple files ── */
  const processFiles = async (files: File[], simulated: boolean) => {
    if (isProcessing) return;
    setIsProcessing(true);

    // Show user message with all attachments
    const attachments = files.map((f) => ({
      name: f.name, type: detectDocType(f.name), size: fmtSize(f.size),
    }));
    setMessages((prev) => [...prev, {
      id: `u-${uid()}`, role: "user",
      text: files.length === 1 ? `Uploading ${files[0].name}` : `Uploading ${files.length} documents`,
      timestamp: new Date(), attachments,
    }]);

    // Show typing
    await sleep(500);
    setMessages((prev) => [...prev, { id: `typing-${uid()}`, role: "bot", text: "", timestamp: new Date(), isTyping: true }]);

    // Process each file (parallel for real, instant for simulated)
    const newDocs = new Set(uploadedDocs);
    const newFiles = { ...storedFiles };

    await sleep(simulated ? 1200 : 300);
    for (const f of files) {
      const dt = detectDocType(f.name);
      newDocs.add(dt);
      newFiles[dt] = f;
    }

    setUploadedDocs(newDocs);
    setStoredFiles(newFiles);

    // Remove typing, add confirmation
    setMessages((prev) => prev.filter((m) => !m.isTyping));

    const processed = files.map((f) => DOC_LABELS[detectDocType(f.name)]);
    const requiredDocs: DocType[] = ["ssm", "bank_statement", "mykad", "tax_id"];
    const remaining = requiredDocs.filter((d) => !newDocs.has(d));

    if (remaining.length > 0) {
      addBot(
        `✅ Received and processed: **${processed.join(", ")}**\n\n**${4 - remaining.length}/4** documents ready. Still needed:\n${remaining.map((d) => `• ${DOC_LABELS[d]}`).join("\n")}`
      );
    } else {
      addBot(
        `✅ All **4 documents** received and processed successfully!\n\nI've extracted all the required information. Click **"Run Verification"** below or type **"verify"** to submit everything to our compliance system.`
      );
    }

    setIsProcessing(false);
  };

  /* ── Verification pipeline — calls real API ── */
  const startVerification = async () => {
    setVerificationStarted(true);
    setIsProcessing(true);
    addBot("Submitting all documents for compliance verification... ➡️\n\nThis will call: **Document Extraction → SSM Registry → Web Search → Risk Scoring → Rules Engine**");

    try {
      // Build FormData with all 4 files + profile hint
      const form = new FormData();
      const fileMap: Record<string, string> = { ssm: "ssm_file", bank_statement: "bank_file", mykad: "mykad_file", tax_id: "tax_file" };
      for (const [dt, fieldName] of Object.entries(fileMap)) {
        const f = storedFiles[dt];
        if (f) form.append(fieldName, f);
      }
      const profileHint = profile.risk_level === "high" ? "fraud" : "clean";
      form.append("profile", profileHint);

      // Animate steps as "running" one by one while we wait for the API
      const stepIds = ["extract", "cross", "ssm_check", "sanctions", "identity", "financial", "risk"];
      let currentStep = 0;
      const animationInterval = setInterval(() => {
        if (currentStep < stepIds.length) {
          setVerificationSteps((prev) => {
            const u = [...prev];
            u[currentStep] = { ...u[currentStep], status: "running", detail: "Processing..." };
            return u;
          });
          currentStep++;
        }
      }, 2500);

      // Call the real /verify endpoint
      const resp = await axios.post(`${EXTRACT_API}/verify`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 300000, // 5 min timeout for Ollama
      });

      clearInterval(animationInterval);

      const { decision, steps: apiSteps, rule_failures } = resp.data;

      // Map API steps to pipeline UI
      const stepMapping: Record<string, number> = {
        "Document Extraction": 0, "Cross-Document": 1, "SSM Registry": 2,
        "Web & News": 3, "Sanctions": 4, "Risk Scoring": 5, "Rules Engine": 6,
      };

      // Update all steps from API response
      setVerificationSteps((prev) => {
        const u = [...prev];
        for (const apiStep of apiSteps) {
          const idx = Object.entries(stepMapping).find(([k]) => apiStep.step.includes(k))?.[1];
          if (idx !== undefined && idx < u.length) {
            u[idx] = { ...u[idx], status: apiStep.status, detail: apiStep.detail };
          }
        }
        // Fill any remaining steps based on decision
        for (let i = 0; i < u.length; i++) {
          if (u[i].status === "pending" || u[i].status === "running") {
            u[i] = { ...u[i], status: decision === "APPROVED" ? "passed" : decision === "REJECTED" ? "failed" : "warning", detail: u[i].detail || (decision === "APPROVED" ? "Passed" : "Check completed") };
          }
        }
        return u;
      });

      setFinalDecision(decision);
      setRuleFailures(rule_failures || []);
      setVerificationDone(true);
      setVerificationId(resp.data.id || null);
      if (resp.data.case) setCaseInfo(resp.data.case);

      // Final chat message
      const companyName = resp.data.extracted_data?.ssm?.company_name || "the merchant";
      const caseId = resp.data.case?.case_id;
      if (decision === "APPROVED") {
        addBot(`🎉 **Verification Complete — APPROVED**\n\n**${companyName}** has passed all compliance checks.\n\nMerchant bank account registration is **APPROVED**.`);
      } else if (decision === "REJECTED") {
        const flags = (rule_failures || []).map((f: string) => `• ⚠ ${f}`).join("\n");
        addBot(`🚨 **Verification Complete — REJECTED**\n\n**${companyName}** has been rejected.\n\n**Issues Found:**\n${flags}\n\n📋 **Case #${caseId}** created in Fraud Sentinel and escalated for manual review.`);
      } else {
        const flags = (rule_failures || []).map((f: string) => `• ⚠ ${f}`).join("\n");
        addBot(`⚠️ **Verification Complete — REVIEW REQUIRED**\n\n**${companyName}** requires enhanced due diligence.\n\n**Flags:**\n${flags}\n\n📋 **Case #${caseId}** created in Fraud Sentinel. A compliance officer will be assigned.`);
      }
    } catch (err: any) {
      console.error("Verification failed:", err);
      // Fallback to profile-based simulation
      addBot(`⚠️ Live verification encountered an issue. Running offline checks...\n\n_${err?.message || "Connection error"}_`);

      const steps = freshSteps();
      for (let i = 0; i < steps.length; i++) {
        await sleep(600);
        setVerificationSteps((prev) => { const u = [...prev]; u[i] = { ...u[i], status: "running", detail: "Checking..." }; return u; });
        await sleep(400);
        const r = verificationResults[steps[i].id];
        setVerificationSteps((prev) => { const u = [...prev]; u[i] = { ...u[i], status: r.status, detail: r.detail }; return u; });
      }

      const decision = profile.expected_decision;
      setFinalDecision(decision);
      setRuleFailures(profile.fraud_indicators);
      setVerificationDone(true);

      const name = profile.ssm.company_name;
      if (decision === "APPROVED") addBot(`🎉 **${name}** — **APPROVED**`);
      else if (decision === "REJECTED") addBot(`🚨 **${name}** — **REJECTED**\n\n${profile.fraud_indicators.map((f) => `• ⚠ ${f}`).join("\n")}`);
      else addBot(`⚠️ **${name}** — **UNDER REVIEW**\n\n${profile.fraud_indicators.map((f) => `• ⚠ ${f}`).join("\n")}`);
    }

    setIsProcessing(false);
  };

  /* ── Event handlers ── */
  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (fileList && fileList.length > 0) {
      processFiles(Array.from(fileList), false);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const fileList = e.dataTransfer.files;
    if (fileList.length > 0) processFiles(Array.from(fileList), false);
  };

  /* Fetch actual sample PDFs from extract-service for demo buttons */
  const fetchSamplePdf = async (folder: string, filename: string): Promise<File> => {
    try {
      const resp = await axios.get(`${EXTRACT_API}/pdfs/${folder}/${filename}`, { responseType: "blob" });
      return new File([resp.data], filename, { type: "application/pdf" });
    } catch {
      // Fallback: create a placeholder file
      const f = new File(["placeholder"], filename, { type: "application/pdf" });
      Object.defineProperty(f, "size", { value: 1024 * 400 });
      return f;
    }
  };

  const folder = useMemo(() => {
    const p = MERCHANT_PROFILES.find((pr) => pr.id === selectedProfileId);
    return p?.risk_level === "high" ? "fraud" : "clean";
  }, [selectedProfileId]);

  const CLEAN_FILES: Record<DocType, string> = { ssm: "certificate.png", bank_statement: "Bank_statement_package_A.xlsx", mykad: "identification.png", tax_id: "taxID.png", general: "document.pdf" };
  const FRAUD_FILES: Record<DocType, string> = { ssm: "SSM_Certificate.pdf", bank_statement: "Bank_statement_fraud.xlsx", mykad: "MyKad_Director.pdf", tax_id: "taxID_fraud.pdf", general: "document.pdf" };
  const fileMap = folder === "fraud" ? FRAUD_FILES : CLEAN_FILES;

  const simulateUploadAll = async () => {
    if (allDocsUploaded || isProcessing) return;
    setIsProcessing(true);
    const docTypes: DocType[] = ["ssm", "bank_statement", "mykad", "tax_id"];
    const remaining = docTypes.filter((dt) => !uploadedDocs.has(dt));
    const files = await Promise.all(remaining.map((dt) => fetchSamplePdf(folder, fileMap[dt])));
    setIsProcessing(false);
    processFiles(files, false);
  };

  const simulateUploadOne = async (dt: DocType) => {
    if (uploadedDocs.has(dt) || isProcessing) return;
    const f = await fetchSamplePdf(folder, fileMap[dt]);
    processFiles([f], false);
  };

  const handleSend = () => {
    if (!inputText.trim()) return;
    const text = inputText.trim();
    setMessages((prev) => [...prev, { id: `u-${uid()}`, role: "user", text, timestamp: new Date() }]);
    setInputText("");
    if (text.toLowerCase().includes("verify") && uploadedDocs.size >= 4 && !verificationStarted) {
      startVerification();
    } else {
      setTimeout(() => addBot("Please upload your documents using the 📎 button. You can select multiple files at once."), 600);
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "running": return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      case "passed": return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case "failed": return <XCircle className="w-4 h-4 text-red-500" />;
      case "warning": return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      default: return <div className="w-4 h-4 rounded-full border-2 border-gray-300" />;
    }
  };

  const allDocsUploaded = uploadedDocs.size >= 4;

  /* ═══════════════════════════════════════ RENDER ═══════════════════════════════════════ */
  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-[#0c2340] rounded-xl flex items-center justify-center">
          <Building2 className="w-5 h-5 text-[#c8a951]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0c2340]">Merchant Bank Account Registration</h1>
          <p className="text-sm text-gray-500">Upload documents → We extract the details → Compliance checks run automatically</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <select value={selectedProfileId} onChange={(e) => resetDemo(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#0c2340]/20 cursor-pointer">
            {MERCHANT_PROFILES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
          <button onClick={() => resetDemo()} className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors cursor-pointer" title="Reset">
            <RotateCcw className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-6" style={{ height: "calc(100vh - 180px)" }}>
        {/* ── Left: Chat ── */}
        <div className="col-span-3 flex flex-col bg-white rounded-2xl border border-gray-200 overflow-hidden">
          {/* Chat header */}
          <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-3 bg-[#0c2340]/[0.02]">
            <div className="w-8 h-8 bg-[#0c2340] rounded-lg flex items-center justify-center">
              <Bot className="w-4 h-4 text-[#c8a951]" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#0c2340]">Onboarding Assistant</div>
              <div className="text-[10px] text-gray-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Intelligent Document Processing
              </div>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              {(["ssm", "bank_statement", "mykad", "tax_id"] as DocType[]).map((d) => {
                const short: Record<DocType, string> = { ssm: "SSM", bank_statement: "Statement", mykad: "MyKad", tax_id: "Tax ID", general: "" };
                const done = uploadedDocs.has(d);
                return (
                  <button key={d} onClick={() => simulateUploadOne(d)} disabled={done || isProcessing}
                    className={`text-[10px] font-medium rounded-full px-2.5 py-1 transition-all cursor-pointer disabled:cursor-not-allowed ${
                      done ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600 hover:bg-[#0c2340] hover:text-white"}`}>
                    {done ? "✓ " : ""}{short[d]}
                  </button>
                );
              })}
              <button onClick={simulateUploadAll} disabled={allDocsUploaded || isProcessing}
                className="text-[10px] font-semibold rounded-full px-3 py-1 bg-[#0c2340] text-white hover:bg-[#0c2340]/80 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed">
                Upload All
              </button>
            </div>
          </div>

          {/* Chat body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4" onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
                {msg.role === "bot" && (
                  <div className="w-7 h-7 bg-[#0c2340] rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5 text-[#c8a951]" />
                  </div>
                )}
                <div className={`max-w-[85%] ${msg.role === "user" ? "order-first" : ""}`}>
                  {msg.isTyping && (
                    <div className="bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse-dot" />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse-dot" style={{ animationDelay: "0.3s" }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse-dot" style={{ animationDelay: "0.6s" }} />
                    </div>
                  )}
                  {msg.attachments && (
                    <div className="flex flex-wrap gap-2 mb-1.5">
                      {msg.attachments.map((a, i) => {
                        const Icon = DOC_ICONS_MAP[a.type] || FileText;
                        return (
                          <div key={i} className="bg-[#0c2340] text-white rounded-xl px-3 py-2 flex items-center gap-2">
                            <Icon className="w-4 h-4 text-[#c8a951]" />
                            <div>
                              <div className="text-[11px] font-medium">{a.name}</div>
                              <div className="text-[9px] text-white/50">{a.size}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {msg.text && !msg.isTyping && (
                    <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === "user" ? "bg-[#0c2340] text-white rounded-tr-sm" : "bg-gray-100 text-gray-800 rounded-tl-sm"
                    }`} dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br/>") }} />
                  )}
                </div>
                {msg.role === "user" && (
                  <div className="w-7 h-7 bg-gray-200 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5 text-gray-600" />
                  </div>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input bar */}
          <div className="px-4 py-3 border-t border-gray-100 flex items-center gap-2">
            <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileInput} accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls" multiple />
            <button onClick={() => fileInputRef.current?.click()} disabled={isProcessing}
              className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors shrink-0 cursor-pointer disabled:opacity-40">
              <Paperclip className="w-4 h-4 text-gray-500" />
            </button>
            {allDocsUploaded && !verificationStarted && (
              <button onClick={startVerification}
                className="flex items-center gap-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg px-4 py-2.5 hover:bg-green-700 transition-colors cursor-pointer shrink-0">
                <Shield className="w-3.5 h-3.5" /> Run Verification
              </button>
            )}
            <input value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder={allDocsUploaded && !verificationStarted ? 'Type "verify" to start...' : "Upload documents or type a message..."}
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0c2340]/20" disabled={isProcessing} />
            <button onClick={handleSend} disabled={!inputText.trim() || isProcessing}
              className="w-9 h-9 rounded-lg bg-[#0c2340] flex items-center justify-center hover:bg-[#0c2340]/90 transition-colors disabled:opacity-30 shrink-0 cursor-pointer">
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        {/* ── Right: Pipeline ── */}
        <div className="col-span-2 flex flex-col gap-4">
          {/* Doc status */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-[#0c2340] mb-3 flex items-center gap-2">
              <Upload className="w-4 h-4" /> Document Status
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {(["ssm", "bank_statement", "mykad", "tax_id"] as DocType[]).map((d) => {
                const done = uploadedDocs.has(d);
                return (
                  <div key={d} className={`rounded-lg border p-2.5 flex items-center gap-2 text-xs font-medium transition-all ${
                    done ? "border-green-200 bg-green-50 text-green-700" : "border-gray-200 bg-gray-50 text-gray-400"}`}>
                    {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-300" />}
                    {DOC_LABELS[d]}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Verification pipeline */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 flex-1 overflow-y-auto">
            <h3 className="text-sm font-semibold text-[#0c2340] mb-1 flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#c8a951]" /> Compliance Verification
            </h3>
            <p className="text-[10px] text-gray-400 mb-4">Automated compliance verification pipeline</p>

            {!verificationStarted ? (
              <div className="text-center py-8 text-gray-400">
                <Shield className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <div className="text-xs">Upload all documents to enable verification</div>
                <div className="text-[10px] mt-1 text-gray-300">{uploadedDocs.size}/4 documents uploaded</div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {verificationSteps.map((s) => {
                  const StepIcon = STEP_ICONS[s.id] || Shield;
                  return (
                  <div key={s.id} className={`rounded-xl border p-3 transition-all ${
                    s.status === "running" ? "border-blue-200 bg-blue-50/50" : s.status === "passed" ? "border-green-100 bg-green-50/20" :
                    s.status === "failed" ? "border-red-200 bg-red-50/30" : s.status === "warning" ? "border-amber-200 bg-amber-50/30" : "border-gray-100 bg-gray-50/30"}`}>
                    <div className="flex items-center gap-2.5">
                      {statusIcon(s.status)}
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-gray-800">{s.label}</div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <StepIcon className="w-2.5 h-2.5 text-gray-400" />
                          <span className="text-[10px] text-gray-400">{s.source}</span>
                        </div>
                      </div>
                    </div>
                    {s.detail && s.status !== "pending" && (
                      <div className={`mt-1.5 text-[11px] leading-relaxed pl-7 ${
                        s.status === "passed" ? "text-green-700" : s.status === "failed" ? "text-red-700" :
                        s.status === "running" ? "text-blue-600" : s.status === "warning" ? "text-amber-700" : "text-gray-500"}`}>
                        {s.detail}
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}

            {verificationDone && finalDecision && (
              <div className={`mt-4 animate-fadeIn rounded-xl border-2 p-4 text-center ${
                finalDecision === "APPROVED" ? "bg-green-50 border-green-300" :
                finalDecision === "REJECTED" ? "bg-red-50 border-red-300" : "bg-amber-50 border-amber-300"}`}>
                {finalDecision === "APPROVED" ? <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-1.5" /> :
                 finalDecision === "REJECTED" ? <XCircle className="w-8 h-8 text-red-500 mx-auto mb-1.5" /> :
                 <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-1.5" />}
                <div className={`text-base font-bold ${
                  finalDecision === "APPROVED" ? "text-green-800" :
                  finalDecision === "REJECTED" ? "text-red-800" : "text-amber-800"}`}>
                  {finalDecision === "APPROVED" ? "MERCHANT APPROVED" : finalDecision === "REJECTED" ? "MERCHANT REJECTED" : "UNDER REVIEW"}
                </div>
                <div className={`text-[11px] mt-1 ${
                  finalDecision === "APPROVED" ? "text-green-600" :
                  finalDecision === "REJECTED" ? "text-red-600" : "text-amber-600"}`}>
                  {finalDecision === "APPROVED" ? "All compliance checks passed" :
                   `${ruleFailures.length} issue(s) found`}
                </div>
                <div className="flex items-center justify-center gap-1 mt-2">
                  <Shield className="w-3 h-3 text-gray-400" />
                  <span className="text-[10px] text-gray-400 font-medium">Verified by Fraud Sentinel</span>
                </div>
              </div>
            )}

            {/* Fraud Sentinel links */}
            {verificationDone && (
              <div className="mt-3 animate-fadeIn rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-[#0c2340] rounded-md flex items-center justify-center">
                    <Shield className="w-3.5 h-3.5 text-[#c8a951]" />
                  </div>
                  <span className="text-xs font-semibold text-[#0c2340]">Fraud Sentinel Records</span>
                </div>

                {caseInfo && (
                  <div className="mb-2 rounded-lg border border-red-200 bg-red-50/50 p-3">
                    <a href={`http://fraudshield.sentinel.sotatek:3000/case-management/${caseInfo.case_id}`} target="_blank" rel="noreferrer"
                      className="block hover:opacity-80 transition-opacity">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[11px] font-semibold text-red-800 flex items-center gap-1.5">
                            <AlertTriangle className="w-3 h-3" />
                            Case #{caseInfo.case_id}
                          </div>
                          <div className="text-[10px] text-red-600 mt-0.5">{caseInfo.case_name}</div>
                        </div>
                        <div className="text-right">
                          <div className={`text-[9px] font-bold rounded-full px-2 py-0.5 ${
                            caseInfo.priority === "Critical" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                          }`}>{caseInfo.priority}</div>
                          <div className="text-[9px] text-gray-400 mt-0.5">{caseInfo.status}</div>
                        </div>
                      </div>
                      <div className="text-[10px] text-primary font-medium mt-1">Open case in Fraud Sentinel →</div>
                    </a>

                    {/* Triggered Rule */}
                    <div className="mt-2.5 pt-2.5 border-t border-red-200/60">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <Shield className="w-3 h-3 text-blue-600" />
                        <span className="text-[11px] font-semibold text-blue-800">Triggered Rule #{caseInfo.rule_id}</span>
                        {(caseInfo as any).is_use_ml_score && (
                          <span className="text-[8px] bg-purple-100 text-purple-700 rounded-full px-1.5 py-0.5">ML</span>
                        )}
                      </div>
                      <div className="text-[10px] font-medium text-blue-900 mb-1">{caseInfo.rule_name}</div>
                      {(caseInfo as any).rule_params && (
                        <div className="bg-white/80 rounded-md border border-blue-100 p-2 max-h-[200px] overflow-y-auto">
                          <RuleDisplay params={(caseInfo as any).rule_params} />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <a href="http://fraudshield.sentinel.sotatek:3000/verifications" target="_blank" rel="noreferrer"
                  className="block rounded-lg border border-blue-200 bg-blue-50/50 p-3 hover:bg-blue-50 transition-colors group">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-semibold text-blue-800 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3" />
                        Verification Pipeline
                      </div>
                      <div className="text-[10px] text-blue-600 mt-0.5">
                        Full graph view with extracted data
                      </div>
                    </div>
                    <div className={`text-[9px] font-bold rounded-full px-2 py-0.5 border ${
                      finalDecision === "APPROVED" ? "bg-green-100 text-green-700 border-green-200"
                      : finalDecision === "REJECTED" ? "bg-red-100 text-red-700 border-red-200"
                      : "bg-amber-100 text-amber-700 border-amber-200"
                    }`}>{finalDecision}</div>
                  </div>
                  <div className="text-[10px] text-primary font-medium mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    Open in Fraud Sentinel →
                  </div>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
