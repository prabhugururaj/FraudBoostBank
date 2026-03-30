import { useState, useEffect } from "react";
import { Loader2, Plus, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import api from "@/ultils/axios";
import { useNavigate } from "react-router-dom";

import ModelIcon from "@/assets/model.svg";
import ApiIcon from "@/assets/api.svg";
import McpIcon from "@/assets/mcp.svg";
import DataIcon from "@/assets/data.svg";

const EXTRACT_API = "http://localhost:8300";

type Tab = "models" | "apis" | "mcp" | "data";

const TAB_CONFIG: { id: Tab; label: string; icon: string; desc: string }[] = [
  { id: "models", label: "Models", icon: ModelIcon, desc: "ML fraud detection models" },
  { id: "apis", label: "APIs", icon: ApiIcon, desc: "Third-party verification APIs" },
  { id: "mcp", label: "MCP Servers", icon: McpIcon, desc: "Tool-based MCP integrations" },
  { id: "data", label: "Data Sources", icon: DataIcon, desc: "External data connections" },
];

/* ─── shared form field ─── */
const Field = ({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div className="flex flex-col gap-1">
    <div className="text-sm text-gray-800 font-medium">{label}</div>
    <Input className="w-full" {...props} />
  </div>
);

/* ═══════════════════════ MODELS TAB ═══════════════════════ */
interface MLModel {
  id: number; name: string; domain: string; model_type: string; description: string;
  endpoint: string; version: string; accuracy: string;
  input_features: { name: string; type: string; description: string; example: string }[];
  output: Record<string, { type: string; description: string }>;
}

const ModelsTab = () => {
  const [models, setModels] = useState<MLModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${EXTRACT_API}/ml-models`).then(r => r.json()).then(d => { setModels(d); if (d.length) setExpanded(d[0].id); }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const domainBadge = (d: string) => d === "transaction" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700";

  const save = () => {
    setSaving(true);
    api.post("/models", { modelName: name, modelUrl: url, authToken: token })
      .then(() => { setShowAdd(false); setName(""); setUrl(""); setToken(""); toast.success("Model registered"); })
      .catch(e => toast.error(e?.response?.data?.message || "Failed"))
      .finally(() => setSaving(false));
  };

  if (loading) return <div className="text-center py-16 text-gray-400"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm text-gray-500">{models.length} model(s) available</div>
      </div>

      {models.map(m => (
        <Card key={m.id} className={`transition-all ${expanded === m.id ? "border-primary/40 shadow-md" : ""}`}>
          <CardHeader className="cursor-pointer" onClick={() => setExpanded(expanded === m.id ? null : m.id)}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center"><img src={ModelIcon} alt="" className="w-6 h-6" /></div>
                <div>
                  <CardTitle className="text-base">{m.name}</CardTitle>
                  <div className="text-xs text-gray-500 mt-0.5">{m.description}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] font-semibold rounded-full px-2.5 py-0.5 bg-gray-100 text-gray-700">{m.model_type}</span>
                <span className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${domainBadge(m.domain)}`}>
                  {m.domain === "transaction" ? "💳 Transaction" : "🏢 Merchant"}
                </span>
                <span className="text-[10px] text-gray-400">v{m.version}</span>
                <span className="text-[10px] font-medium text-green-600 bg-green-50 rounded-full px-2 py-0.5">{m.accuracy}</span>
              </div>
            </div>
          </CardHeader>
          {expanded === m.id && (
            <CardContent className="pt-0">
              <div className="text-[10px] text-gray-400 font-mono mb-3">Endpoint: {m.endpoint}</div>
              <div className="mb-4">
                <div className="text-sm font-semibold text-gray-700 mb-2">Input Features ({m.input_features.length})</div>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="grid grid-cols-[1fr_80px_2fr_1fr] gap-0 px-3 py-1.5 bg-gray-50 text-[10px] font-semibold text-gray-500 border-b">
                    <span>Field</span><span>Type</span><span>Description</span><span>Example</span>
                  </div>
                  <div className="divide-y divide-gray-50 max-h-[300px] overflow-y-auto">
                    {m.input_features.map((f, i) => (
                      <div key={i} className="grid grid-cols-[1fr_80px_2fr_1fr] gap-0 px-3 py-1.5 text-xs">
                        <span className="font-mono font-medium text-primary">{f.name}</span>
                        <span className="text-gray-400">{f.type}</span>
                        <span className="text-gray-600">{f.description}</span>
                        <span className="text-gray-400 font-mono text-[11px]">{f.example}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <div className="text-sm font-semibold text-gray-700 mb-2">Output Fields</div>
                <div className="border border-gray-200 rounded-lg overflow-hidden divide-y divide-gray-50">
                  {Object.entries(m.output).map(([k, v]) => (
                    <div key={k} className="px-3 py-1.5 flex items-center gap-3 text-xs">
                      <span className="font-mono font-medium text-primary w-[30%]">{k}</span>
                      <span className="text-gray-400 w-[15%]">{v.type}</span>
                      <span className="text-gray-600 flex-1">{v.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      ))}

      <div className="pt-2">
        {!showAdd ? (
          <Button variant="outline" onClick={() => setShowAdd(true)} className="w-full"><Plus className="w-4 h-4 mr-2" /> Register New Model</Button>
        ) : (
          <Card>
            <CardHeader><CardTitle className="text-base">Register New Model</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Field label="Model Name" value={name} onChange={e => setName(e.target.value)} placeholder="eg., Custom Fraud Model v3" />
              <Field label="Endpoint URL" value={url} onChange={e => setUrl(e.target.value)} placeholder="eg., https://api.model.com/v1/score" />
              <Field label="Auth Token (Optional)" value={token} onChange={e => setToken(e.target.value)} placeholder="Bearer token or API key" />
              <div className="flex gap-2 mt-2">
                <Button onClick={save} disabled={saving || !name || !url}>{saving && <Loader2 className="w-4 h-4 animate-spin mr-1" />}Connect Model</Button>
                <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════ APIS TAB ═══════════════════════ */
interface APIDef {
  id: number; name: string; category: string; provider: string; domain: string;
  endpoint: string; method: string; description: string; status: string;
  input_params: { name: string; type: string; required: boolean; description: string; example: string }[];
  output_fields: { name: string; type: string; description: string }[];
}

const catColor: Record<string, string> = {
  "Business Verification": "bg-blue-100 text-blue-700", "Identity Verification": "bg-indigo-100 text-indigo-700",
  "Credit Risk": "bg-orange-100 text-orange-700", "Location Verification": "bg-teal-100 text-teal-700",
  "Digital Risk": "bg-pink-100 text-pink-700", "Compliance": "bg-red-100 text-red-700",
};

const ApisTab = () => {
  const [apis, setApis] = useState<APIDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState(""); const [url, setUrl] = useState(""); const [key, setKey] = useState(""); const [doc, setDoc] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${EXTRACT_API}/api-catalog`).then(r => r.json()).then(d => { setApis(d); if (d.length) setExpanded(d[0].id); }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const domBadge = (d: string) => d === "transaction" ? "bg-blue-100 text-blue-700" : d === "merchant" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-700";

  const save = () => {
    setSaving(true);
    api.post("/external_api", { apiName: name, apiUrl: url, apiKey: key, apiDocUrl: doc || url })
      .then(() => { setShowAdd(false); setName(""); setUrl(""); setKey(""); setDoc(""); toast.success("API registered"); })
      .catch(e => toast.error(e?.response?.data?.message || "Failed"))
      .finally(() => setSaving(false));
  };

  if (loading) return <div className="text-center py-16 text-gray-400"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>;

  return (
    <div className="space-y-4">
      <div className="text-sm text-gray-500 mb-2">{apis.length} API(s) available</div>
      {apis.map(a => (
        <Card key={a.id} className={`transition-all ${expanded === a.id ? "border-primary/40 shadow-md" : ""}`}>
          <CardHeader className="cursor-pointer" onClick={() => setExpanded(expanded === a.id ? null : a.id)}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center"><img src={ApiIcon} alt="" className="w-6 h-6" /></div>
                <div>
                  <CardTitle className="text-base">{a.name}</CardTitle>
                  <div className="text-xs text-gray-500 mt-0.5">{a.provider} — {a.description.slice(0, 80)}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${catColor[a.category] || "bg-gray-100 text-gray-700"}`}>{a.category}</span>
                <span className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${domBadge(a.domain)}`}>
                  {a.domain === "transaction" ? "💳 Txn" : a.domain === "merchant" ? "🏢 Merchant" : "🔄 Both"}
                </span>
                <span className="text-[10px] font-mono text-gray-400">{a.method}</span>
              </div>
            </div>
          </CardHeader>
          {expanded === a.id && (
            <CardContent className="pt-0">
              <div className="text-[10px] text-gray-400 font-mono mb-3">{a.endpoint}</div>
              <div className="mb-4">
                <div className="text-sm font-semibold text-gray-700 mb-2">Request Parameters ({a.input_params.length})</div>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="grid grid-cols-[1fr_70px_40px_2fr_1fr] gap-0 px-3 py-1.5 bg-gray-50 text-[10px] font-semibold text-gray-500 border-b">
                    <span>Param</span><span>Type</span><span>Req</span><span>Description</span><span>Example</span>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {a.input_params.map((p, i) => (
                      <div key={i} className="grid grid-cols-[1fr_70px_40px_2fr_1fr] gap-0 px-3 py-1.5 text-xs">
                        <span className="font-mono font-medium text-primary">{p.name}</span>
                        <span className="text-gray-400">{p.type}</span>
                        <span>{p.required ? <span className="text-red-500">●</span> : <span className="text-gray-300">○</span>}</span>
                        <span className="text-gray-600">{p.description}</span>
                        <span className="text-gray-400 font-mono text-[11px] truncate">{p.example}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <div className="text-sm font-semibold text-gray-700 mb-2">Response Fields ({a.output_fields.length})</div>
                <div className="border border-gray-200 rounded-lg overflow-hidden divide-y divide-gray-50">
                  {a.output_fields.map((f, i) => (
                    <div key={i} className="px-3 py-1.5 flex items-center gap-3 text-xs">
                      <span className="font-mono font-medium text-primary w-[30%]">{f.name}</span>
                      <span className="text-gray-400 w-[15%]">{f.type}</span>
                      <span className="text-gray-600 flex-1">{f.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      ))}
      <div className="pt-2">
        {!showAdd ? (
          <Button variant="outline" onClick={() => setShowAdd(true)} className="w-full"><Plus className="w-4 h-4 mr-2" /> Register New API</Button>
        ) : (
          <Card>
            <CardHeader><CardTitle className="text-base">Register New API</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Field label="API Name" value={name} onChange={e => setName(e.target.value)} placeholder="eg., Custom Verification API" />
              <Field label="Base URL" value={url} onChange={e => setUrl(e.target.value)} placeholder="eg., https://api.provider.com/v1" />
              <Field label="API Key" value={key} onChange={e => setKey(e.target.value)} placeholder="Enter your API key" />
              <Field label="Documentation URL" value={doc} onChange={e => setDoc(e.target.value)} placeholder="eg., https://docs.provider.com" />
              <div className="flex gap-2 mt-2">
                <Button onClick={save} disabled={saving || !name || !url}>{saving && <Loader2 className="w-4 h-4 animate-spin mr-1" />}Connect API</Button>
                <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════ MCP TAB ═══════════════════════ */
interface MCPDef {
  id: number; name: string; provider: string; transport: string; url: string;
  domain: string; description: string; status: string;
  tools: { name: string; description: string; input: string; output: string; enabled: boolean }[];
}

const transportBadge: Record<string, string> = { SSE: "bg-blue-100 text-blue-700", HTTP: "bg-teal-100 text-teal-700", Stdio: "bg-gray-100 text-gray-700" };
const MCP_TRANSPORTS = [
  { name: "SSE (Server-Sent Events)", value: "sse" },
  { name: "Stdio (Standard I/O)", value: "stdio" },
  { name: "HTTP (Streamable HTTP)", value: "http" },
];

const McpTab = () => {
  const [servers, setServers] = useState<MCPDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState(""); const [url, setUrl] = useState(""); const [transport, setTransport] = useState(""); const [token, setToken] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${EXTRACT_API}/mcp-catalog`).then(r => r.json()).then(d => { setServers(d); if (d.length) setExpanded(d[0].id); }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const domBadge = (d: string) => d === "transaction" ? "bg-blue-100 text-blue-700" : d === "merchant" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-700";

  const save = () => {
    setSaving(true);
    api.post("/external_api", { apiName: `[MCP] ${name}`, apiUrl: url, apiKey: token || "mcp-no-auth", apiDocUrl: url })
      .then(() => { setShowAdd(false); setName(""); setUrl(""); setTransport(""); setToken(""); toast.success("MCP Server registered"); })
      .catch(e => toast.error(e?.response?.data?.message || "Failed"))
      .finally(() => setSaving(false));
  };

  if (loading) return <div className="text-center py-16 text-gray-400"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>;

  return (
    <div className="space-y-4">
      <div className="text-sm text-gray-500 mb-2">{servers.length} MCP server(s) available • {servers.reduce((n, s) => n + s.tools.filter(t => t.enabled).length, 0)} active tools</div>
      {servers.map(m => (
        <Card key={m.id} className={`transition-all ${expanded === m.id ? "border-primary/40 shadow-md" : ""}`}>
          <CardHeader className="cursor-pointer" onClick={() => setExpanded(expanded === m.id ? null : m.id)}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center"><img src={McpIcon} alt="" className="w-6 h-6" /></div>
                <div>
                  <CardTitle className="text-base">{m.name}</CardTitle>
                  <div className="text-xs text-gray-500 mt-0.5">{m.provider} — {m.description.slice(0, 80)}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${transportBadge[m.transport] || "bg-gray-100 text-gray-700"}`}>{m.transport}</span>
                <span className={`text-[10px] font-semibold rounded-full px-2.5 py-0.5 ${domBadge(m.domain)}`}>
                  {m.domain === "transaction" ? "💳 Txn" : m.domain === "merchant" ? "🏢 Merchant" : "🔄 Both"}
                </span>
                <span className="text-[10px] text-green-600 font-medium bg-green-50 rounded-full px-2 py-0.5">
                  {m.tools.filter(t => t.enabled).length}/{m.tools.length} tools
                </span>
              </div>
            </div>
          </CardHeader>
          {expanded === m.id && (
            <CardContent className="pt-0">
              <div className="text-[10px] text-gray-400 font-mono mb-3">{m.url}</div>
              <div className="text-sm font-semibold text-gray-700 mb-2">Available Tools ({m.tools.length})</div>
              <div className="space-y-2">
                {m.tools.map(t => (
                  <div key={t.name} className={`rounded-lg border p-3 ${t.enabled ? "border-green-200 bg-green-50/30" : "border-gray-200 bg-gray-50/50 opacity-60"}`}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${t.enabled ? "bg-green-500" : "bg-gray-300"}`} />
                        <span className="text-sm font-mono font-semibold text-primary">{t.name}</span>
                      </div>
                      <span className={`text-[10px] font-medium rounded-full px-2 py-0.5 ${t.enabled ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                        {t.enabled ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div className="text-xs text-gray-600 mb-2">{t.description}</div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div><span className="text-gray-400 font-medium">Input: </span><span className="text-gray-600 font-mono">{t.input}</span></div>
                      <div><span className="text-gray-400 font-medium">Output: </span><span className="text-gray-600 font-mono">{t.output}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          )}
        </Card>
      ))}
      <div className="pt-2">
        {!showAdd ? (
          <Button variant="outline" onClick={() => setShowAdd(true)} className="w-full"><Plus className="w-4 h-4 mr-2" /> Register New MCP Server</Button>
        ) : (
          <Card>
            <CardHeader><CardTitle className="text-base">Register New MCP Server</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Field label="Server Name" value={name} onChange={e => setName(e.target.value)} placeholder="eg., Custom Compliance MCP" />
              <Field label="Server URL" value={url} onChange={e => setUrl(e.target.value)} placeholder="eg., https://mcp.provider.com/sse" />
              <div className="flex flex-col gap-1">
                <div className="text-sm text-gray-800 font-medium">Transport Type</div>
                <Select value={transport} onValueChange={setTransport}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select Transport" /></SelectTrigger>
                  <SelectContent>{MCP_TRANSPORTS.map(t => <SelectItem key={t.value} value={t.value}>{t.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Field label="Auth Token (Optional)" value={token} onChange={e => setToken(e.target.value)} placeholder="Bearer token or API key" />
              <div className="flex gap-2 mt-2">
                <Button onClick={save} disabled={saving || !name || !url}>{saving && <Loader2 className="w-4 h-4 animate-spin mr-1" />}Register Server</Button>
                <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════ DATA TAB ═══════════════════════ */
const DATA_SOURCES = [
  { name: "PostgreSQL", value: "postgresql" }, { name: "MySQL", value: "mysql" },
  { name: "MongoDB", value: "mongodb" }, { name: "Amazon S3 Bucket", value: "s3" },
  { name: "Google BigQuery", value: "bigquery" },
];

const DataTab = () => (
  <div className="space-y-4">
    <div className="text-sm text-gray-500 mb-2">Connect external data sources to enrich fraud detection signals.</div>
    <Card>
      <CardHeader><CardTitle className="text-base">Connect Data Source</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Field label="Data Source Name" placeholder="eg., User Activity Log" />
        <div className="flex flex-col gap-1">
          <div className="text-sm text-gray-800 font-medium">Data Source Type</div>
          <Select>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select Data Source Type" /></SelectTrigger>
            <SelectContent>{DATA_SOURCES.map(s => <SelectItem key={s.value} value={s.value}>{s.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Field label="Connection String / ARN" placeholder="Enter your connection details" />
        <Button className="w-fit mt-2">Connect Data Source</Button>
      </CardContent>
    </Card>
  </div>
);

/* ═══════════════════════ MAIN PAGE ═══════════════════════ */
const Integrations = () => {
  const [tab, setTab] = useState<Tab>("models");
  const navigate = useNavigate();

  const counts: Record<Tab, string> = { models: "2", apis: "6", mcp: "4", data: "—" };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">Integrations</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your models, APIs, MCP servers, and data sources in one place.</p>
        </div>
        <Button variant="outline" onClick={() => navigate("/rules")}>
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Rules
        </Button>
      </div>

      {/* Tab bar */}
      <div className="flex gap-2 mb-6">
        {TAB_CONFIG.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-medium transition-all cursor-pointer border ${
              tab === t.id
                ? "bg-primary text-white border-primary shadow-sm"
                : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
            }`}
          >
            <img src={t.icon} alt="" className={`w-5 h-5 ${tab === t.id ? "brightness-0 invert" : ""}`} />
            <div className="text-left">
              <div className="leading-tight">{t.label}</div>
              <div className={`text-[10px] leading-tight mt-0.5 ${tab === t.id ? "text-white/70" : "text-gray-400"}`}>
                {counts[t.id] !== "—" ? `${counts[t.id]} available` : t.desc}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "models" && <ModelsTab />}
      {tab === "apis" && <ApisTab />}
      {tab === "mcp" && <McpTab />}
      {tab === "data" && <DataTab />}
    </div>
  );
};

export default Integrations;
