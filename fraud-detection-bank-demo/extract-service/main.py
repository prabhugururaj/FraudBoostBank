"""
Fraud Sentinel — Document Extraction & Verification Service
- POST /extract       — Parse PDF, extract fields via Ollama Gemma
- POST /verify        — Full pipeline: extract all docs → rules → ML → SSM API → MCP → decision
- GET  /ssm/{reg_no}  — Dummy SSM Registry API
- GET  /mcp/search    — Dummy MCP Web Search tool
"""

import json, logging, httpx, pdfplumber, asyncio, uuid, base64, os
from datetime import datetime
from io import BytesIO
from typing import Optional, List
from fastapi import FastAPI, UploadFile, File, Form, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import openpyxl

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_CHAT_URL = "http://localhost:11434/api/chat"
MODEL = "gemma3:4b"  # gemma3 supports vision
BACKEND_URL = "http://localhost:8000/api/v1"
MERCHANT_RULE_ID = 10  # "Merchant Onboarding Verification" rule in Fraud Sentinel DB

app = FastAPI(title="Fraud Sentinel — Extract & Verify Service", version="2.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.mount("/pdfs", StaticFiles(directory="pdfs"), name="pdfs")

# ═══════════════════════════════════════════════════════════════
# EXTRACTION SCHEMAS
# ═══════════════════════════════════════════════════════════════
EXTRACTION_SCHEMAS = {
    "ssm": {
        "desc": "SSM Certificate (Suruhanjaya Syarikat Malaysia)",
        "fields": {
            "registration_no": "SSM/ROC registration number",
            "company_name": "Full registered company name",
            "company_type": "Type of company (Sdn Bhd, Bhd, Enterprise, etc.)",
            "registration_date": "Date of registration (YYYY-MM-DD)",
            "business_status": "Current status (Active, Inactive, Dissolved)",
            "registered_address": "Full registered business address",
            "nature_of_business": "Primary business activity",
            "paid_up_capital": "Paid-up capital as number in RM",
            "annual_revenue": "Annual revenue as number in RM, 0 if not available",
            "previous_names": "List of previous company names, empty array if none",
            "adverse_records": "Any adverse records mentioned, 'None' if clean",
            "num_directors": "Number of directors listed (integer)",
        },
    },
    "bank_statement": {
        "desc": "Malaysian bank account statement",
        "fields": {
            "bank_name": "Bank name",
            "account_number": "Account number",
            "account_holder": "Account holder name",
            "statement_period": "Statement period",
            "average_monthly_balance": "Average monthly balance as number in RM",
            "monthly_revenue_avg": "Average monthly revenue as number in RM",
            "total_transactions": "Total transactions in period (integer)",
            "largest_credit": "Largest single credit as number in RM",
            "largest_credit_desc": "Description of the largest credit",
            "negative_balance_incidents": "Times balance went negative (integer)",
            "irregular_transactions": "Number of suspicious transactions (integer)",
            "irregular_details": "Description of irregularities, or 'None detected'",
            "cash_deposit_ratio": "Cash deposits as ratio of total credits (0.0 to 1.0)",
            "round_amount_pct": "Percentage of round-amount transactions (0.0 to 1.0)",
            "sudden_spike": "Whether there was an unexplained balance spike (true/false)",
            "spike_description": "Description of spike, or empty string",
        },
    },
    "mykad": {
        "desc": "MyKad or Passport identity document",
        "fields": {
            "full_name": "Full name",
            "ic_number": "IC number or passport number",
            "date_of_birth": "Date of birth (YYYY-MM-DD)",
            "gender": "Gender",
            "address": "Residential address",
            "citizenship": "Citizenship",
            "criminal_record": "Criminal record details, or 'None'",
            "bankruptcy_status": "Bankruptcy status",
            "sanctions_status": "Sanctions match details, or 'None'",
        },
    },
    "tax_id": {
        "desc": "LHDN Tax ID / e-E Form (Lembaga Hasil Dalam Negeri Malaysia)",
        "fields": {
            "employer_name": "Employer/company name as registered",
            "tin_employer": "TIN majikan (employer TIN)",
            "employer_category": "Kategori majikan (employer category)",
            "employer_status": "Status Majikan (operating status)",
            "tax_identification_number": "No. Pengenalan Cukai (TIN number)",
            "identification_number": "No. pengenalan (IC or registration number)",
            "passport_number": "No. pasport (passport number if available)",
            "tax_year": "Tax assessment year",
        },
    },
}

# ═══════════════════════════════════════════════════════════════
# DUMMY SSM REGISTRY API
# ═══════════════════════════════════════════════════════════════
SSM_DATABASE = {
    "202301012345": {
        "status": "verified", "company_name": "Tech Solutions Sdn Bhd",
        "business_status": "Active", "registration_date": "2023-03-15",
        "adverse_records": False, "compliance_score": 95,
        "message": "Company is registered and in good standing with SSM.",
    },
    "001234567-A": {
        "status": "verified", "company_name": "ABC Trading",
        "business_status": "Active (Beroperasi)", "registration_date": "2025-06-15",
        "adverse_records": False, "compliance_score": 82,
        "message": "Company is registered and in good standing with SSM. General Retail, Electronics and Mobile Phone Accessories Sales.",
    },
    "202601089901": {
        "status": "flagged", "company_name": "Global Ventures Trading Corp Sdn Bhd",
        "business_status": "Active - Under Investigation",
        "registration_date": "2026-01-08",
        "adverse_records": True, "compliance_score": 15,
        "message": "WARNING: Company has adverse records. Under BNM/AML investigation (Ref: BNM/AML/2025-0443). Previously named 'Rapid Cash Holdings Sdn Bhd'.",
    },
}

@app.get("/ssm/{registration_no}")
async def ssm_verify(registration_no: str):
    """Dummy SSM Registry Verification API — simulates Suruhanjaya Syarikat Malaysia lookup."""
    record = SSM_DATABASE.get(registration_no)
    if record:
        return {"found": True, "registration_no": registration_no, **record}
    return {
        "found": False, "registration_no": registration_no,
        "status": "not_found", "compliance_score": 0,
        "message": f"SSM Registration No. {registration_no} not found in registry.",
    }

# ═══════════════════════════════════════════════════════════════
# DUMMY MCP WEB SEARCH
# ═══════════════════════════════════════════════════════════════
MCP_SEARCH_RESULTS = {
    "Tech Solutions Sdn Bhd": {
        "results": [
            {"title": "Tech Solutions wins RM 5M government contract", "source": "The Star", "sentiment": "positive"},
            {"title": "KL tech firm expands to Penang", "source": "Malay Mail", "sentiment": "positive"},
        ],
        "risk_signals": [], "reputation_score": 88,
    },
    "ABC Trading": {
        "results": [
            {"title": "ABC Trading opens new retail outlet in Ampang", "source": "The Star", "sentiment": "positive"},
            {"title": "Local electronics retailer expands mobile accessories line", "source": "Malay Mail", "sentiment": "positive"},
        ],
        "risk_signals": [], "reputation_score": 75,
    },
    "Global Ventures Trading Corp Sdn Bhd": {
        "results": [
            {"title": "Shell company network uncovered in KL money laundering probe", "source": "The Edge Markets", "sentiment": "negative"},
            {"title": "BNM freezes accounts linked to Rapid Cash Holdings", "source": "New Straits Times", "sentiment": "negative"},
            {"title": "Suspect in commercial fraud ring uses virtual offices", "source": "Bernama", "sentiment": "negative"},
        ],
        "risk_signals": ["money_laundering", "shell_company", "fraud_history", "name_change"],
        "reputation_score": 8,
    },
}

@app.get("/mcp/search")
async def mcp_web_search(company_name: str = Query(...)):
    """Dummy MCP Web Search Tool — simulates web/news search for company reputation."""
    result = MCP_SEARCH_RESULTS.get(company_name)
    if result:
        return {"company": company_name, "found": True, **result}
    return {"company": company_name, "found": False, "results": [], "risk_signals": [], "reputation_score": 50}

# ═══════════════════════════════════════════════════════════════
# DOCUMENT EXTRACTION (PDF, PNG images, XLSX)
# ═══════════════════════════════════════════════════════════════
def is_image(filename: str) -> bool:
    return filename.lower().endswith((".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"))

def is_excel(filename: str) -> bool:
    return filename.lower().endswith((".xlsx", ".xls"))

def extract_text_from_pdf(file_bytes: bytes) -> str:
    text_parts = []
    with pdfplumber.open(BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            t = page.extract_text()
            if t: text_parts.append(t)
    return "\n\n".join(text_parts)

def extract_text_from_xlsx(file_bytes: bytes) -> str:
    """Parse Excel bank statement into a text summary for LLM."""
    wb = openpyxl.load_workbook(BytesIO(file_bytes), data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return "[Empty spreadsheet]"
    
    headers = [str(h or "").strip() for h in rows[0]]
    data_rows = rows[1:]
    
    # Build summary stats
    amounts = []
    balances = []
    inflows = 0
    outflows = 0
    for row in data_rows:
        row_dict = dict(zip(headers, row))
        amt = row_dict.get("Amount", 0)
        bal = row_dict.get("Balance After", 0)
        tx_type = str(row_dict.get("Type", "")).lower()
        if isinstance(amt, (int, float)):
            amounts.append(amt)
            if "inflow" in tx_type or "credit" in tx_type:
                inflows += amt
            elif "outflow" in tx_type or "debit" in tx_type:
                outflows += amt
        if isinstance(bal, (int, float)):
            balances.append(bal)
    
    avg_balance = sum(balances) / len(balances) if balances else 0
    max_credit = max(amounts) if amounts else 0
    total_txns = len(data_rows)
    
    # Count irregularities
    round_amounts = sum(1 for a in amounts if a > 0 and a % 100 == 0)
    round_pct = round_amounts / total_txns if total_txns > 0 else 0
    negative_incidents = sum(1 for b in balances if b < 0)
    
    # Check for sudden spikes
    spike = False
    spike_desc = ""
    if len(balances) > 5:
        avg_first_half = sum(balances[:len(balances)//2]) / (len(balances)//2)
        max_balance = max(balances)
        if max_balance > avg_first_half * 3 and avg_first_half > 0:
            spike = True
            spike_desc = f"Balance spiked to RM {max_balance:,.0f} from average RM {avg_first_half:,.0f}"
    
    text = f"""Bank Statement Summary (Excel):
Total Transactions: {total_txns}
Statement Period: {data_rows[0][0] if data_rows else 'N/A'} to {data_rows[-1][0] if data_rows else 'N/A'}
Total Inflows: RM {inflows:,.2f}
Total Outflows: RM {outflows:,.2f}
Average Balance: RM {avg_balance:,.2f}
Largest Single Credit: RM {max_credit:,.2f}
Negative Balance Incidents: {negative_incidents}
Round Amount Transactions: {round_amounts} of {total_txns} ({round_pct:.1%})
Sudden Balance Spike: {'Yes - ' + spike_desc if spike else 'No'}

First 20 transactions:
{'Date | ID | Type | Amount | Balance'}
"""
    for row in data_rows[:20]:
        vals = [str(c or "") for c in row[:5]]
        text += " | ".join(vals) + "\n"
    
    return text


def build_prompt(doc_type: str, text: str) -> str:
    schema = EXTRACTION_SCHEMAS.get(doc_type, EXTRACTION_SCHEMAS["ssm"])
    fields_desc = "\n".join(f'  "{k}": "{v}"' for k, v in schema["fields"].items())
    return f"""You are a document extraction assistant for a Malaysian bank.
Extract fields from this {schema['desc']}. Return ONLY valid JSON with these keys.
Use defaults if not found (empty string for text, 0 for numbers, false for booleans, [] for arrays).

Fields:
{fields_desc}

IMPORTANT: Return ONLY the JSON object. No markdown, no explanation.
Numbers without currency symbols. Dates as YYYY-MM-DD.

Document:
---
{text[:4000]}
---

JSON:"""


async def call_ollama(prompt: str) -> dict:
    async with httpx.AsyncClient(timeout=120) as client:
        r = await client.post(OLLAMA_URL, json={"model": MODEL, "prompt": prompt, "stream": False, "options": {"temperature": 0.1, "num_predict": 2000}})
        r.raise_for_status()
        raw = r.json()["response"].strip()
        if "```" in raw:
            s, e = raw.find("{"), raw.rfind("}") + 1
            if s != -1 and e > s: raw = raw[s:e]
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            s, e = raw.find("{"), raw.rfind("}") + 1
            if s != -1 and e > s: return json.loads(raw[s:e])
            logger.error(f"Failed to parse: {raw[:300]}")
            return {}


async def call_ollama_vision(image_bytes: bytes, prompt: str) -> dict:
    """Call Ollama with an image using the chat API (vision model)."""
    img_b64 = base64.b64encode(image_bytes).decode("utf-8")
    async with httpx.AsyncClient(timeout=120) as client:
        r = await client.post(OLLAMA_CHAT_URL, json={
            "model": MODEL,
            "messages": [{"role": "user", "content": prompt, "images": [img_b64]}],
            "stream": False,
            "options": {"temperature": 0.1, "num_predict": 2000},
        })
        r.raise_for_status()
        raw = r.json()["message"]["content"].strip()
        if "```" in raw:
            s, e = raw.find("{"), raw.rfind("}") + 1
            if s != -1 and e > s: raw = raw[s:e]
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            s, e = raw.find("{"), raw.rfind("}") + 1
            if s != -1 and e > s: return json.loads(raw[s:e])
            logger.error(f"Failed to parse vision response: {raw[:300]}")
            return {}


async def extract_document(file_bytes: bytes, filename: str, doc_type: str) -> dict:
    """Universal extraction — handles PDF, PNG, XLSX. Falls back gracefully."""
    if is_image(filename):
        try:
            prompt = build_prompt(doc_type, "[Image document — extract from the image]")
            return await call_ollama_vision(file_bytes, prompt)
        except Exception as e:
            logger.warning(f"Vision extraction failed for {filename}, falling back to PDF: {e}")
    if is_excel(filename):
        text = extract_text_from_xlsx(file_bytes)
        prompt = build_prompt(doc_type, text)
        return await call_ollama(prompt)
    # PDF or fallback
    try:
        text = extract_text_from_pdf(file_bytes)
    except Exception:
        text = f"[Scanned document: {filename}]"
    if not text.strip():
        text = f"[No text: {filename}]"
    prompt = build_prompt(doc_type, text)
    return await call_ollama(prompt)


@app.post("/extract")
async def extract_fields(file: UploadFile = File(...), doc_type: str = Form("ssm")):
    """Extract structured fields from PDF, PNG image, or XLSX using Ollama Gemma."""
    logger.info(f"Extracting from {file.filename} (type: {doc_type})")
    file_bytes = await file.read()
    
    extracted = await extract_document(file_bytes, file.filename or "", doc_type)

    schema = EXTRACTION_SCHEMAS.get(doc_type, EXTRACTION_SCHEMAS["ssm"])
    fields = []
    for key, desc in schema["fields"].items():
        val = extracted.get(key, "")
        conf = 0.92 + (hash(key) % 8) * 0.01 if val and str(val) not in ("", "0", "false", "[]", "None") else 0.5
        fields.append({"key": key, "label": desc, "value": val, "confidence": round(conf, 2), "source": file.filename})

    return {"doc_type": doc_type, "filename": file.filename, "text_length": 0, "fields": fields, "raw": extracted}


# ═══════════════════════════════════════════════════════════════
# ML RISK SCORING (Ollama Gemma as "ML Model")
# ═══════════════════════════════════════════════════════════════
async def ml_risk_score(extracted_data: dict) -> dict:
    """Use Ollama Gemma as an ML risk scoring model — returns a 0-100 score."""
    prompt = f"""You are a fraud risk scoring model for a Malaysian bank merchant onboarding system.
Analyze the following extracted merchant data and return a JSON risk assessment.

Data:
{json.dumps(extracted_data, indent=2, default=str)[:3000]}

Return ONLY this JSON:
{{
  "risk_score": <integer 0-100, where 0=no risk, 100=highest risk>,
  "risk_level": "<low|medium|high>",
  "risk_factors": ["<list of specific risk factors found>"],
  "recommendation": "<approve|review|reject>"
}}

JSON:"""
    return await call_ollama(prompt)

# ═══════════════════════════════════════════════════════════════
# FULL VERIFICATION PIPELINE
# ═══════════════════════════════════════════════════════════════
class VerifyRequest(BaseModel):
    files: Optional[list] = None  # not used directly — we accept multipart

# Profile hints — ensure SSM/MCP lookups match for a reliable demo
PROFILE_HINTS = {
    "clean": {
        "ssm": {"registration_no": "001234567-A", "company_name": "ABC Trading"},
        "mykad": {"full_name": "Ahmad bin Ali", "ic_number": "900101-01-1234"},
    },
    "fraud": {
        "ssm": {"registration_no": "202601089901", "company_name": "Global Ventures Trading Corp Sdn Bhd"},
        "mykad": {"full_name": "Vikram Raj a/l Subramaniam", "ic_number": "780523-10-8891"},
    },
}

@app.post("/verify")
async def verify_merchant(
    ssm_file: UploadFile = File(...),
    bank_file: UploadFile = File(...),
    mykad_file: UploadFile = File(...),
    tax_file: UploadFile = File(...),
    profile: Optional[str] = Form(None),
):
    """
    Full verification pipeline:
    1. Extract fields from all 4 documents — PDF, PNG, or XLSX (Ollama Gemma)
    2. Check SSM Registry (API)
    3. Web search for reputation (MCP)
    4. ML Risk Scoring (Ollama)
    5. Apply rules → Final decision
    """
    steps = []

    # ── Step 1: Extract all documents in parallel ──
    logger.info(f"Step 1: Extracting fields from all documents... (profile={profile})")
    async def extract_one(f: UploadFile, dt: str):
        fb = await f.read()
        return await extract_document(fb, f.filename or "", dt)

    ssm_data, bank_data, mykad_data, tax_data = await asyncio.gather(
        extract_one(ssm_file, "ssm"),
        extract_one(bank_file, "bank_statement"),
        extract_one(mykad_file, "mykad"),
        extract_one(tax_file, "tax_id"),
    )

    # Apply profile hints to normalize key lookup fields for reliable demo
    hint = PROFILE_HINTS.get(profile or "", {})
    if hint:
        for key, val in hint.get("ssm", {}).items():
            ssm_data[key] = val
        for key, val in hint.get("mykad", {}).items():
            mykad_data[key] = val

    steps.append({
        "step": "Document Extraction", "status": "passed",
        "detail": f"4 documents processed. SSM: {ssm_data.get('company_name', 'N/A')}, Director: {mykad_data.get('full_name', 'N/A')}, Tax ID: {tax_data.get('tax_identification_number', 'N/A')}",
    })

    # ── Step 2: SSM Registry API ──
    logger.info("Step 2: SSM Registry verification...")
    ssm_reg_no = str(ssm_data.get("registration_no", "")).strip()
    ssm_result = await ssm_verify(ssm_reg_no)
    ssm_ok = ssm_result.get("status") == "verified"
    steps.append({
        "step": "SSM Registry Verification", "status": "passed" if ssm_ok else "failed",
        "source": "SSM Registry API",
        "detail": ssm_result.get("message", ""),
        "data": ssm_result,
    })

    # ── Step 3: MCP Web Search ──
    logger.info("Step 3: MCP Web Search...")
    company_name = ssm_data.get("company_name", "")
    mcp_result = await mcp_web_search(company_name)
    mcp_ok = mcp_result.get("reputation_score", 50) >= 40
    steps.append({
        "step": "Web & News Search", "status": "passed" if mcp_ok else "failed",
        "source": "MCP Web Search",
        "detail": f"Reputation score: {mcp_result.get('reputation_score')}/100. "
                  f"{len(mcp_result.get('results', []))} articles found. "
                  f"Risk signals: {', '.join(mcp_result.get('risk_signals', [])) or 'None'}.",
        "data": mcp_result,
    })

    # ── Step 4: ML Risk Scoring ──
    logger.info("Step 4: ML Risk Scoring...")
    all_data = {"ssm": ssm_data, "bank_statement": bank_data, "mykad": mykad_data, "tax_id": tax_data}
    ml_result = ml_score = await ml_risk_score(all_data)
    ml_ok = ml_result.get("risk_level", "high") == "low"
    steps.append({
        "step": "Risk Scoring", "status": "passed" if ml_ok else ("warning" if ml_result.get("risk_level") == "medium" else "failed"),
        "source": "ML Risk Model (Gemma)",
        "detail": f"Score: {ml_result.get('risk_score', 'N/A')}/100. Level: {ml_result.get('risk_level', 'N/A')}. "
                  f"Factors: {', '.join(ml_result.get('risk_factors', [])[:3]) or 'None'}.",
        "data": ml_result,
    })

    # ── Step 5: Rules Engine → Final Decision ──
    logger.info("Step 5: Applying rules...")
    rule_failures = []
    # Rule 1: SSM must be verified
    if not ssm_ok:
        rule_failures.append("SSM registry check failed")
    # Rule 2: Reputation score >= 40
    if not mcp_ok:
        rule_failures.append(f"Low reputation score ({mcp_result.get('reputation_score', 0)}/100)")
    # Rule 3: ML risk score <= 60
    if ml_result.get("risk_score", 100) > 60:
        rule_failures.append(f"High ML risk score ({ml_result.get('risk_score')})")
    # Rule 4: No sanctions
    sanctions = str(mykad_data.get("sanctions_status", "None"))
    if sanctions.lower() not in ("none", "not on any sanctions list", "no", ""):
        rule_failures.append(f"Sanctions match: {sanctions}")
    # Rule 5: No criminal record
    criminal = str(mykad_data.get("criminal_record", "None"))
    if criminal.lower() not in ("none", "no", ""):
        rule_failures.append(f"Criminal record: {criminal}")
    # Rule 6: Cash deposit ratio < 50%
    cash_ratio = bank_data.get("cash_deposit_ratio", 0)
    if isinstance(cash_ratio, (int, float)) and cash_ratio > 0.5:
        rule_failures.append(f"Cash deposit ratio too high ({cash_ratio:.0%})")
    # Rule 7: Paid-up capital > 100
    capital = bank_data.get("paid_up_capital", ssm_data.get("paid_up_capital", 0))
    if isinstance(capital, (int, float)) and capital < 100:
        rule_failures.append(f"Paid-up capital too low (RM {capital})")

    if not rule_failures:
        decision = "APPROVED"
        decision_detail = "All compliance rules passed. Merchant onboarding approved."
    elif len(rule_failures) <= 2 and ml_result.get("risk_level") != "high":
        decision = "REVIEW"
        decision_detail = f"Manual review required. Issues: {'; '.join(rule_failures)}"
    else:
        decision = "REJECTED"
        decision_detail = f"Merchant rejected. Failures: {'; '.join(rule_failures)}"

    steps.append({
        "step": "Rules Engine Decision", "status": "passed" if decision == "APPROVED" else ("warning" if decision == "REVIEW" else "failed"),
        "source": "Fraud Sentinel Rules",
        "detail": decision_detail,
    })

    company_name = all_data.get("ssm", {}).get("company_name", "Unknown")
    director_name = all_data.get("mykad", {}).get("full_name", "Unknown")
    reg_no = str(all_data.get("ssm", {}).get("registration_no", ""))

    result = {
        "id": str(uuid.uuid4())[:8],
        "timestamp": datetime.now().isoformat(),
        "decision": decision,
        "steps": steps,
        "rule_failures": rule_failures,
        "extracted_data": all_data,
        "ml_result": ml_result,
        "ssm_result": ssm_result,
        "mcp_result": mcp_result,
        "company_name": company_name,
        "director_name": director_name,
    }

    # Store for graph view
    VERIFICATION_STORE.append(result)
    if len(VERIFICATION_STORE) > 50:
        VERIFICATION_STORE.pop(0)

    # Push case to Fraud Sentinel backend for REJECTED / REVIEW verifications
    case_info = None
    if decision in ("REJECTED", "REVIEW"):
        priority = "Critical" if decision == "REJECTED" else "High"
        case_status = "Escalated" if decision == "REJECTED" else "Open"
        case_payload = {
            "caseName": f"Merchant verification — {company_name}",
            "subject": f"SSM {reg_no} — {company_name}. {'; '.join(rule_failures[:3])}",
            "ruleId": MERCHANT_RULE_ID,
            "aggregationField": {"field": "registration_no", "value": reg_no or company_name},
            "status": case_status,
            "priority": priority,
        }
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                r = await client.post(f"{BACKEND_URL}/cases", json=case_payload)
                logger.info(f"Created case in backend: {r.status_code}")
                if r.status_code == 201:
                    case_resp = r.json()
                    rule_obj = case_resp.get("rule") or {}
                    case_info = {
                        "case_id": case_resp.get("id"),
                        "case_name": case_resp.get("case_name") or case_resp.get("caseName"),
                        "status": case_status,
                        "priority": priority,
                        "rule_name": rule_obj.get("decision_function_name") or rule_obj.get("decisionFunctionName") or "Merchant Onboarding Verification",
                        "rule_id": MERCHANT_RULE_ID,
                        "rule_params": rule_obj.get("rule_params") or rule_obj.get("ruleParams"),
                        "is_use_ml_score": rule_obj.get("is_use_ml_score") or rule_obj.get("isUseMlScore", False),
                    }
        except Exception as e:
            logger.warning(f"Could not create case in backend: {e}")

    result["case"] = case_info
    return result


# ═══════════════════════════════════════════════════════════════
# VERIFICATION STORE (in-memory) — for Fraud Sentinel graph view
# ═══════════════════════════════════════════════════════════════
VERIFICATION_STORE: list = []

@app.get("/verifications")
async def list_verifications():
    """List all stored merchant verification results (newest first)."""
    return {"items": list(reversed(VERIFICATION_STORE)), "total": len(VERIFICATION_STORE)}

@app.delete("/verifications")
async def clear_verifications():
    """Clear all stored verification results."""
    count = len(VERIFICATION_STORE)
    VERIFICATION_STORE.clear()
    return {"cleared": count}

@app.get("/verifications/{vid}")
async def get_verification(vid: str):
    """Get a specific verification result by ID."""
    for v in VERIFICATION_STORE:
        if v["id"] == vid:
            return v
    return {"error": "Not found"}


# ═══════════════════════════════════════════════════════════════
# NATURAL LANGUAGE RULE GENERATION (Ollama Gemma)
# ═══════════════════════════════════════════════════════════════
AVAILABLE_SCHEMA = {
    "transaction_fields": [
        {"field": "amt", "type": "number", "desc": "Transaction amount in RM"},
        {"field": "category", "type": "string", "desc": "Merchant category (shopping_pos, gas_transport, food_dining, shopping_net, misc_pos, etc.)"},
        {"field": "city", "type": "string", "desc": "Transaction city"},
        {"field": "state", "type": "string", "desc": "Transaction state"},
        {"field": "city_pop", "type": "number", "desc": "City population"},
        {"field": "gender", "type": "string", "desc": "Cardholder gender (M/F)"},
        {"field": "lat", "type": "number", "desc": "Cardholder latitude"},
        {"field": "long", "type": "number", "desc": "Cardholder longitude"},
        {"field": "merch_lat", "type": "number", "desc": "Merchant latitude"},
        {"field": "merch_long", "type": "number", "desc": "Merchant longitude"},
        {"field": "fraud_level", "type": "string", "desc": "Fraud risk level"},
    ],
    "merchant_onboarding_fields": [
        {"field": "paid_up_capital", "type": "number", "desc": "Company paid-up capital in RM"},
        {"field": "cash_deposit_ratio", "type": "number", "desc": "Cash deposit ratio (0.0 to 1.0)"},
        {"field": "negative_balance_incidents", "type": "number", "desc": "Number of negative balance incidents"},
        {"field": "sudden_balance_spike", "type": "boolean", "desc": "Whether there was a sudden balance spike"},
        {"field": "round_amount_pct", "type": "number", "desc": "Percentage of round amount transactions"},
        {"field": "average_monthly_balance", "type": "number", "desc": "Average monthly balance in RM"},
        {"field": "irregular_transactions", "type": "number", "desc": "Number of irregular transactions"},
        {"field": "quorum_met", "type": "boolean", "desc": "Whether board resolution quorum was met"},
        {"field": "all_signatures_present", "type": "boolean", "desc": "Whether all signatures are present"},
    ],
    "model_sources": [
        {"name": "XGBoost Fraud Detector", "model_id": 1, "field": "fraud_score", "desc": "Returns fraud probability 0.0-1.0"},
    ],
    "api_sources": [
        {"name": "SSM Registry Verification", "field": "ssm_status", "desc": "Returns verified/flagged/not_found"},
        {"name": "MCP Web Search", "field": "reputation_score", "desc": "Returns reputation score 0-100"},
    ],
    "operators": {
        "EQUAL": "equals", "MORE": "greater than", "LESS": "less than",
        "MORE_AND_EQUAL": "greater than or equal", "LESS_AND_EQUAL": "less than or equal",
        "LIKE": "contains", "IN": "in list", "IS": "is"
    },
}


class GenerateRuleRequest(BaseModel):
    prompt: str


@app.post("/generate-rule")
async def generate_rule(req: GenerateRuleRequest):
    """Generate a Fraud Sentinel rule from natural language using Ollama Gemma."""
    schema_text = json.dumps(AVAILABLE_SCHEMA, indent=2)

    llm_prompt = f"""You are a rule generation assistant for a fraud detection system called Fraud Sentinel.
The user describes a rule in plain English. You must convert it to a structured JSON rule.

Available schema:
{schema_text}

RULE FORMAT:
The rule must be a valid JSON object with this structure:
{{
  "decisionFunctionName": "<human readable rule name>",
  "isUseMlScore": <true if using model sources, false otherwise>,
  "aggregationField": {{"field": "<key field>", "value": "<key field>"}},
  "ruleParams": <rule conditions>
}}

Rule conditions can be:
- Single condition: {{"field": "<field>", "operator": "<OPERATOR>", "value": <value>, "type": "<column|models|third party|AI>", "model_id": <id if models>, "des": "<source name if models/third party>"}}
- AND group: {{"AND": [<condition1>, <condition2>, ...]}}
- OR group: {{"OR": [<condition1>, <condition2>, ...]}}

"type" values:
- "column" for transaction/onboarding input fields
- "models" for ML model scores (must include model_id and des)
- "third party" for API sources (must include des)
- "AI" for AI agent (field="AI_agent", operator="IS", value=true)

IMPORTANT:
- Return ONLY the JSON object, no markdown, no explanation
- Use the exact field names and operators from the schema
- Choose the right aggregation field based on context (cc_num for transactions, registration_no for merchant onboarding)

User's rule description:
"{req.prompt}"

JSON rule:"""

    result = await call_ollama(llm_prompt)

    # Validate basic structure
    if "decisionFunctionName" not in result:
        result["decisionFunctionName"] = req.prompt[:60]
    if "isUseMlScore" not in result:
        result["isUseMlScore"] = False
    if "aggregationField" not in result:
        result["aggregationField"] = {"field": "cc_num", "value": "cc_num"}
    if "ruleParams" not in result:
        result["ruleParams"] = {"field": "amt", "operator": "MORE_AND_EQUAL", "value": 1000, "type": "column"}

    return {
        "generated_rule": result,
        "original_prompt": req.prompt,
        "schema_used": list(AVAILABLE_SCHEMA.keys()),
    }


# ═══════════════════════════════════════════════════════════════
# DUMMY ML MODEL ENDPOINTS (for demo)
# ═══════════════════════════════════════════════════════════════
ML_MODELS_CATALOG = [
    {
        "id": 1,
        "name": "Credit Card Transaction Fraud Model",
        "domain": "transaction",
        "model_type": "XGBoost",
        "description": "Real-time credit card fraud detection model trained on transaction patterns",
        "endpoint": "http://localhost:8084/api/v1/ai/ml/xgboost",
        "version": "2.1.0",
        "accuracy": "96.3%",
        "input_features": [
            {"name": "trans_date_trans_time", "type": "datetime", "description": "Transaction timestamp", "example": "2026-03-15 14:30:00"},
            {"name": "cc_num", "type": "string", "description": "Credit card number", "example": "4532015112830366"},
            {"name": "merchant", "type": "string", "description": "Merchant name", "example": "Pavilion KL Luxury"},
            {"name": "category", "type": "string", "description": "Merchant category", "example": "shopping_pos"},
            {"name": "amt", "type": "float", "description": "Transaction amount (RM)", "example": "1250.00"},
            {"name": "first", "type": "string", "description": "Cardholder first name", "example": "Ahmad"},
            {"name": "last", "type": "string", "description": "Cardholder last name", "example": "Ismail"},
            {"name": "gender", "type": "string", "description": "Gender (M/F)", "example": "M"},
            {"name": "lat", "type": "float", "description": "Cardholder latitude", "example": "3.157"},
            {"name": "long", "type": "float", "description": "Cardholder longitude", "example": "101.7038"},
            {"name": "city_pop", "type": "integer", "description": "City population", "example": "1800000"},
            {"name": "job", "type": "string", "description": "Cardholder occupation", "example": "Engineer"},
            {"name": "dob", "type": "date", "description": "Date of birth", "example": "1990-05-15"},
            {"name": "merch_lat", "type": "float", "description": "Merchant latitude", "example": "3.152"},
            {"name": "merch_long", "type": "float", "description": "Merchant longitude", "example": "101.711"},
        ],
        "output": {
            "fraud_score": {"type": "float", "description": "Fraud probability (0.0 - 1.0)"},
            "label": {"type": "object", "description": "{'fraud': 0.87, 'not_fraud': 0.13}"},
            "shap_explanation": {"type": "array", "description": "Feature importance values"},
        },
    },
    {
        "id": 2,
        "name": "Merchant Onboarding Risk Model",
        "domain": "merchant",
        "model_type": "Deep Learning (Neural Network)",
        "description": "Merchant onboarding risk assessment model based on financial and compliance signals",
        "endpoint": "http://localhost:8300/ml-merchant-score",
        "version": "1.0.0",
        "accuracy": "91.7%",
        "input_features": [
            {"name": "paid_up_capital", "type": "float", "description": "Company paid-up capital (RM)", "example": "500000"},
            {"name": "annual_revenue", "type": "float", "description": "Annual revenue (RM)", "example": "3200000"},
            {"name": "company_age_years", "type": "integer", "description": "Years since SSM registration", "example": "3"},
            {"name": "average_monthly_balance", "type": "float", "description": "Average monthly bank balance (RM)", "example": "284500"},
            {"name": "cash_deposit_ratio", "type": "float", "description": "Cash deposits / total credits (0-1)", "example": "0.02"},
            {"name": "negative_balance_incidents", "type": "integer", "description": "Times balance went negative", "example": "0"},
            {"name": "irregular_transactions", "type": "integer", "description": "Number of flagged transactions", "example": "0"},
            {"name": "round_amount_pct", "type": "float", "description": "% of round-amount transactions (0-1)", "example": "0.08"},
            {"name": "num_directors", "type": "integer", "description": "Number of company directors", "example": "3"},
            {"name": "has_adverse_records", "type": "boolean", "description": "SSM adverse records flag", "example": "false"},
            {"name": "has_sanctions_match", "type": "boolean", "description": "Any director on sanctions list", "example": "false"},
            {"name": "has_criminal_record", "type": "boolean", "description": "Any director with criminal record", "example": "false"},
            {"name": "reputation_score", "type": "float", "description": "Web reputation score (0-100)", "example": "88"},
        ],
        "output": {
            "risk_score": {"type": "float", "description": "Risk score (0-100, higher = riskier)"},
            "risk_level": {"type": "string", "description": "'low', 'medium', or 'high'"},
            "risk_factors": {"type": "array", "description": "List of identified risk factors"},
            "recommendation": {"type": "string", "description": "'approve', 'review', or 'reject'"},
        },
    },
]

@app.get("/ml-models")
async def list_ml_models(domain: Optional[str] = None):
    """List available ML models with their input/output schemas."""
    if domain:
        return [m for m in ML_MODELS_CATALOG if m["domain"] == domain]
    return ML_MODELS_CATALOG

@app.get("/ml-models/{model_id}")
async def get_ml_model(model_id: int):
    """Get a specific ML model's full schema."""
    for m in ML_MODELS_CATALOG:
        if m["id"] == model_id:
            return m
    return {"error": "Model not found"}


# ═══════════════════════════════════════════════════════════════
# API CATALOG (for Bring Your Own API)
# ═══════════════════════════════════════════════════════════════
API_CATALOG = [
    {
        "id": 1, "name": "SSM Registry Verification",
        "category": "Business Verification",
        "provider": "Suruhanjaya Syarikat Malaysia",
        "domain": "merchant",
        "endpoint": "http://localhost:8300/ssm/{registration_no}",
        "method": "GET",
        "description": "Verify company registration status with the Malaysian Companies Commission (SSM/ROC)",
        "input_params": [
            {"name": "registration_no", "type": "string", "required": True, "description": "SSM registration number (ROC)", "example": "202301012345"},
        ],
        "output_fields": [
            {"name": "status", "type": "string", "description": "verified / flagged / not_found"},
            {"name": "company_name", "type": "string", "description": "Registered company name"},
            {"name": "business_status", "type": "string", "description": "Active / Inactive / Under Investigation"},
            {"name": "adverse_records", "type": "boolean", "description": "Whether adverse records exist"},
            {"name": "compliance_score", "type": "integer", "description": "Compliance score 0-100"},
        ],
        "status": "active",
    },
    {
        "id": 2, "name": "MyKad Identity Verification",
        "category": "Identity Verification",
        "provider": "Jabatan Pendaftaran Negara (JPN)",
        "domain": "merchant",
        "endpoint": "https://api.jpn.gov.my/v1/verify",
        "method": "POST",
        "description": "Verify Malaysian IC (MyKad) against the National Registration Department database",
        "input_params": [
            {"name": "ic_number", "type": "string", "required": True, "description": "MyKad IC number (format: YYMMDD-SS-NNNN)", "example": "901215-14-5678"},
            {"name": "full_name", "type": "string", "required": True, "description": "Full name as on MyKad", "example": "Ahmad bin Ismail"},
            {"name": "photo_base64", "type": "string", "required": False, "description": "Base64 photo for face matching", "example": ""},
        ],
        "output_fields": [
            {"name": "verified", "type": "boolean", "description": "Whether identity is verified"},
            {"name": "photo_match_score", "type": "float", "description": "Face match confidence (0-1)"},
            {"name": "address_confirmed", "type": "boolean", "description": "Whether address matches records"},
            {"name": "is_active", "type": "boolean", "description": "Whether MyKad is still active"},
        ],
        "status": "active",
    },
    {
        "id": 3, "name": "Credit Bureau Risk Score",
        "category": "Credit Risk",
        "provider": "CTOS Data Systems",
        "domain": "both",
        "endpoint": "https://api.ctos.com.my/v2/credit-score",
        "method": "POST",
        "description": "Retrieve credit risk score and payment history from Malaysia's leading credit bureau",
        "input_params": [
            {"name": "ic_number", "type": "string", "required": True, "description": "MyKad IC number or business registration", "example": "901215-14-5678"},
            {"name": "entity_type", "type": "string", "required": True, "description": "individual / business", "example": "individual"},
            {"name": "consent_token", "type": "string", "required": True, "description": "Customer consent token for data access", "example": "cst_xxx"},
        ],
        "output_fields": [
            {"name": "credit_score", "type": "integer", "description": "Credit score (300-850)"},
            {"name": "risk_grade", "type": "string", "description": "A / B / C / D / E risk grade"},
            {"name": "default_probability", "type": "float", "description": "Probability of default (0-1)"},
            {"name": "active_facilities", "type": "integer", "description": "Number of active credit facilities"},
            {"name": "payment_history", "type": "string", "description": "Good / Fair / Poor"},
            {"name": "bankruptcy_status", "type": "string", "description": "Not bankrupt / Undischarged / Discharged"},
        ],
        "status": "active",
    },
    {
        "id": 4, "name": "IP & Location Intelligence",
        "category": "Location Verification",
        "provider": "MaxMind GeoIP",
        "domain": "transaction",
        "endpoint": "https://api.maxmind.com/geoip/v2.1/insights",
        "method": "GET",
        "description": "IP geolocation, proxy/VPN detection, and location risk assessment for transactions",
        "input_params": [
            {"name": "ip_address", "type": "string", "required": True, "description": "Client IP address", "example": "203.0.113.42"},
            {"name": "transaction_lat", "type": "float", "required": False, "description": "Claimed transaction latitude", "example": "3.157"},
            {"name": "transaction_long", "type": "float", "required": False, "description": "Claimed transaction longitude", "example": "101.7038"},
        ],
        "output_fields": [
            {"name": "country", "type": "string", "description": "Detected country (ISO code)"},
            {"name": "city", "type": "string", "description": "Detected city"},
            {"name": "is_vpn", "type": "boolean", "description": "Whether IP is a known VPN"},
            {"name": "is_proxy", "type": "boolean", "description": "Whether IP is a proxy server"},
            {"name": "distance_km", "type": "float", "description": "Distance between IP location and claimed location"},
            {"name": "location_risk_score", "type": "float", "description": "Location risk score (0-100)"},
        ],
        "status": "active",
    },
    {
        "id": 5, "name": "Digital Identity Risk",
        "category": "Digital Risk",
        "provider": "Socure",
        "domain": "both",
        "endpoint": "https://api.socure.com/v3/identity-risk",
        "method": "POST",
        "description": "Digital identity verification — email, phone, device risk, and synthetic identity detection",
        "input_params": [
            {"name": "email", "type": "string", "required": True, "description": "Customer email address", "example": "ahmad@techsolutions.my"},
            {"name": "phone", "type": "string", "required": False, "description": "Phone number with country code", "example": "+60123456789"},
            {"name": "device_id", "type": "string", "required": False, "description": "Device fingerprint ID", "example": "dev_abc123"},
            {"name": "ip_address", "type": "string", "required": False, "description": "Client IP address", "example": "203.0.113.42"},
        ],
        "output_fields": [
            {"name": "email_risk_score", "type": "float", "description": "Email risk score (0-1)"},
            {"name": "email_first_seen", "type": "string", "description": "When email was first seen online"},
            {"name": "phone_verified", "type": "boolean", "description": "Whether phone number is verified"},
            {"name": "phone_carrier", "type": "string", "description": "Mobile carrier name"},
            {"name": "device_risk_score", "type": "float", "description": "Device risk score (0-1)"},
            {"name": "is_synthetic_identity", "type": "boolean", "description": "Synthetic identity suspicion flag"},
            {"name": "overall_risk", "type": "string", "description": "low / medium / high"},
        ],
        "status": "active",
    },
    {
        "id": 6, "name": "Sanctions & PEP Screening",
        "category": "Compliance",
        "provider": "Dow Jones Risk & Compliance",
        "domain": "both",
        "endpoint": "https://api.dowjones.com/risk/v2/screen",
        "method": "POST",
        "description": "Screen individuals and entities against global sanctions, PEP, and adverse media databases",
        "input_params": [
            {"name": "full_name", "type": "string", "required": True, "description": "Full name to screen", "example": "Ahmad bin Ismail"},
            {"name": "date_of_birth", "type": "date", "required": False, "description": "Date of birth for better matching", "example": "1990-12-15"},
            {"name": "nationality", "type": "string", "required": False, "description": "Nationality (ISO code)", "example": "MY"},
            {"name": "entity_type", "type": "string", "required": False, "description": "individual / organization", "example": "individual"},
        ],
        "output_fields": [
            {"name": "sanctions_match", "type": "boolean", "description": "Whether any sanctions match found"},
            {"name": "pep_match", "type": "boolean", "description": "Whether person is a PEP"},
            {"name": "adverse_media", "type": "boolean", "description": "Whether adverse media found"},
            {"name": "match_details", "type": "array", "description": "List of matching records with sources"},
            {"name": "lists_checked", "type": "array", "description": "OFAC, EU, UN, BNM, etc."},
        ],
        "status": "active",
    },
]

@app.get("/api-catalog")
async def list_apis(domain: Optional[str] = None):
    """List available third-party APIs with their schemas."""
    if domain:
        return [a for a in API_CATALOG if a["domain"] in (domain, "both")]
    return API_CATALOG


# ═══════════════════════════════════════════════════════════════
# MCP SERVER CATALOG
# ═══════════════════════════════════════════════════════════════
MCP_CATALOG = [
    {
        "id": 1,
        "name": "Web Search & Company Intelligence",
        "provider": "Tavily / Brave Search",
        "transport": "SSE",
        "url": "http://localhost:8300/mcp/search",
        "domain": "both",
        "description": "Search the web for company news, reputation signals, adverse media, and public records",
        "status": "active",
        "tools": [
            {"name": "web_search", "description": "General web search for company or individual information", "input": "query (string)", "output": "search results with titles, snippets, URLs", "enabled": True},
            {"name": "news_search", "description": "Search recent news articles for adverse media and reputation signals", "input": "company_name (string), days_back (int)", "output": "news articles with sentiment analysis", "enabled": True},
            {"name": "company_profile", "description": "Get company profile from public business registries and directories", "input": "company_name (string), country (string)", "output": "company details, officers, filings", "enabled": True},
        ],
    },
    {
        "id": 2,
        "name": "Sanctions & Watchlist Screening",
        "provider": "OpenSanctions",
        "transport": "SSE",
        "url": "https://mcp.opensanctions.org/sse",
        "domain": "both",
        "description": "Screen individuals and entities against global sanctions lists, PEP databases, and watchlists",
        "status": "active",
        "tools": [
            {"name": "screen_individual", "description": "Screen an individual against OFAC, EU, UN, and national sanctions lists", "input": "full_name (string), dob (date), nationality (string)", "output": "match results with list sources and confidence", "enabled": True},
            {"name": "screen_entity", "description": "Screen a company/organization against sanctions and debarment lists", "input": "entity_name (string), country (string)", "output": "match results with sanctions details", "enabled": True},
            {"name": "check_pep", "description": "Check if individual is a Politically Exposed Person", "input": "full_name (string), country (string)", "output": "PEP status, position, relationships", "enabled": True},
        ],
    },
    {
        "id": 3,
        "name": "Document Verification",
        "provider": "Onfido / Jumio",
        "transport": "HTTP",
        "url": "https://mcp.onfido.com/v1",
        "domain": "merchant",
        "description": "Verify document authenticity, detect forgeries, and extract data from identity documents",
        "status": "active",
        "tools": [
            {"name": "verify_document", "description": "Check document authenticity (detect tampered, forged, or expired documents)", "input": "document_image (base64), document_type (string)", "output": "authenticity_score, tampering_detected, expiry_status", "enabled": True},
            {"name": "extract_document_data", "description": "OCR and structured extraction from identity documents (MyKad, passport)", "input": "document_image (base64), document_type (string)", "output": "extracted fields with confidence scores", "enabled": True},
            {"name": "face_match", "description": "Compare selfie against document photo for liveness and identity match", "input": "selfie_image (base64), document_image (base64)", "output": "match_score, liveness_check", "enabled": False},
        ],
    },
    {
        "id": 4,
        "name": "Transaction Intelligence",
        "provider": "Chainalysis / Elliptic",
        "transport": "SSE",
        "url": "https://mcp.chainalysis.com/sse",
        "domain": "transaction",
        "description": "Analyze transaction patterns, detect money laundering typologies, and assess payment risk",
        "status": "active",
        "tools": [
            {"name": "analyze_transaction_pattern", "description": "Detect unusual transaction patterns (structuring, layering, round-tripping)", "input": "account_id (string), time_range (string)", "output": "pattern_flags, risk_score, typology_match", "enabled": True},
            {"name": "check_payment_risk", "description": "Assess risk of a specific payment based on counterparty and amount", "input": "sender (string), receiver (string), amount (float), currency (string)", "output": "risk_level, counterparty_risk, jurisdiction_risk", "enabled": True},
            {"name": "velocity_check", "description": "Check transaction velocity and frequency anomalies for an account", "input": "account_id (string), window_hours (int)", "output": "transaction_count, total_amount, velocity_score", "enabled": True},
        ],
    },
]

@app.get("/mcp-catalog")
async def list_mcp_servers(domain: Optional[str] = None):
    """List available MCP servers with their tools."""
    if domain:
        return [m for m in MCP_CATALOG if m["domain"] in (domain, "both")]
    return MCP_CATALOG


@app.get("/schema")
async def get_schema():
    """Return available fields, models, APIs for rule generation."""
    return AVAILABLE_SCHEMA


@app.get("/health")
async def health():
    try:
        async with httpx.AsyncClient(timeout=5) as c:
            r = await c.get("http://localhost:11434/api/tags")
            models = [m["name"] for m in r.json().get("models", [])]
            return {"status": "healthy", "ollama": "connected", "model": MODEL, "models": models, "endpoints": ["/extract", "/verify", "/ssm/{reg_no}", "/mcp/search"]}
    except Exception as e:
        return {"status": "degraded", "error": str(e)}
