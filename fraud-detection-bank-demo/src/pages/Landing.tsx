import { useNavigate } from "react-router-dom";
import {
  Building2,
  CreditCard,
  Shield,
  ArrowRight,
  Brain,
  Plug,
  Server,
  CheckCircle2,
} from "lucide-react";

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="animate-fadeIn">
      {/* Hero */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 bg-[#0c2340]/5 border border-[#0c2340]/10 rounded-full px-4 py-1.5 mb-6">
          <Shield className="w-4 h-4 text-[#0c2340]" />
          <span className="text-sm font-medium text-[#0c2340]">
            AI-Powered Fraud Detection for Malaysian Banks
          </span>
        </div>
        <h1 className="text-4xl font-bold text-[#0c2340] mb-4">
          MYBank Digital Banking Portal
        </h1>
        <p className="text-lg text-gray-500 max-w-2xl mx-auto">
          Every transaction and merchant registration is verified in real-time
          through <span className="font-semibold text-[#0c2340]">Fraud Sentinel</span> —
          combining intelligent risk scoring, real-time compliance screening, and automated decision-making to protect your business.
        </p>
      </div>

      {/* Two Flow Cards */}
      <div className="grid grid-cols-2 gap-6 mb-12">
        {/* Merchant Registration */}
        <div
          onClick={() => navigate("/merchant-registration")}
          className="group relative bg-white rounded-2xl border border-gray-200 p-8 cursor-pointer hover:shadow-xl hover:border-[#c8a951]/50 transition-all duration-300"
        >
          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
            <ArrowRight className="w-5 h-5 text-[#c8a951]" />
          </div>
          <div className="w-14 h-14 bg-[#0c2340] rounded-xl flex items-center justify-center mb-6">
            <Building2 className="w-7 h-7 text-[#c8a951]" />
          </div>
          <h2 className="text-xl font-bold text-[#0c2340] mb-2">
            Merchant Bank Account Registration
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            Verify merchant onboarding documents — SSM certificate, director
            IDs (MyKad/Passport), digital signatures, board resolution — using
            automated compliance checks.
          </p>
          <div className="space-y-2">
            {[
              "SSM Certificate Verification",
              "MyKad / Passport Identity Check",
              "Director & Signatory Validation",
              "Sanctions & PEP Screening",
              "Board Resolution Compliance",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-gray-600">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                {item}
              </div>
            ))}
          </div>
          <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0c2340] group-hover:text-[#c8a951] transition-colors">
            Start Registration <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        {/* Transaction Monitoring */}
        <div
          onClick={() => navigate("/transactions")}
          className="group relative bg-white rounded-2xl border border-gray-200 p-8 cursor-pointer hover:shadow-xl hover:border-[#c8a951]/50 transition-all duration-300"
        >
          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
            <ArrowRight className="w-5 h-5 text-[#c8a951]" />
          </div>
          <div className="w-14 h-14 bg-[#0c2340] rounded-xl flex items-center justify-center mb-6">
            <CreditCard className="w-7 h-7 text-[#c8a951]" />
          </div>
          <h2 className="text-xl font-bold text-[#0c2340] mb-2">
            Credit Card Transaction Monitoring
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            Process card transactions in real-time. Each transaction is scored
            by risk scoring, verified through compliance screening, and a
            decision is made — approve, review, or reject.
          </p>
          <div className="space-y-2">
            {[
              "Real-time Fraud Risk Scoring",
              "Automated Rule Evaluation",
              "Device & IP Verification",
              "Intelligent Risk Assessment",
              "Instant Approve / Reject Decision",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-gray-600">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                {item}
              </div>
            ))}
          </div>
          <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0c2340] group-hover:text-[#c8a951] transition-colors">
            View Transactions <ArrowRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Architecture Strip */}
      <div className="bg-white rounded-2xl border border-gray-200 p-8">
        <h3 className="text-lg font-bold text-[#0c2340] mb-6 text-center">
          How Fraud Sentinel Processes Every Request
        </h3>
        <div className="flex items-center justify-between gap-4">
          {[
            { icon: Building2, label: "Bank Portal", desc: "Transaction / Registration" },
            { icon: Shield, label: "Fraud Sentinel", desc: "Risk & Compliance" },
            { icon: Brain, label: "Risk Scoring", desc: "Fraud Detection" },
            { icon: Server, label: "Verification", desc: "Identity, Sanctions" },
            { icon: Plug, label: "Screening", desc: "Device, IP, Reputation" },
          ].map((step, i) => (
            <div key={step.label} className="flex items-center gap-4">
              <div className="text-center">
                <div className="w-14 h-14 mx-auto bg-[#0c2340]/5 rounded-xl flex items-center justify-center mb-2">
                  <step.icon className="w-6 h-6 text-[#0c2340]" />
                </div>
                <div className="text-sm font-semibold text-[#0c2340]">{step.label}</div>
                <div className="text-xs text-gray-400">{step.desc}</div>
              </div>
              {i < 4 && (
                <ArrowRight className="w-5 h-5 text-[#c8a951] shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
