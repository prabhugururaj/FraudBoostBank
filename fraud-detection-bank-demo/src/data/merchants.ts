/* ──────────────────────────────────────────────────────────
   Sample Merchant Profiles — Fraud & Non-Fraud
   Used for: Rules, Model scoring, Agent analysis, MCP checks
   ────────────────────────────────────────────────────────── */

export interface SSMData {
  registration_no: string;
  company_name: string;
  company_type: string;
  registration_date: string;
  business_status: string;
  registered_address: string;
  nature_of_business: string;
  paid_up_capital: number;
  paid_up_capital_display: string;
  annual_revenue: number;
  annual_revenue_display: string;
  company_age_years: number;
  is_active: boolean;
  has_adverse_records: boolean;
  previous_names: string[];
  subsidiary_of: string;
}

export interface BankStatementData {
  bank_name: string;
  account_number: string;
  account_holder: string;
  statement_period: string;
  average_monthly_balance: number;
  average_monthly_balance_display: string;
  monthly_revenue_avg: number;
  monthly_revenue_avg_display: string;
  total_transactions_3mo: number;
  largest_single_credit: number;
  largest_single_credit_display: string;
  largest_credit_description: string;
  negative_balance_incidents: number;
  suspected_irregular_transactions: number;
  irregular_transaction_details: string;
  cash_deposit_ratio: number;
  international_transfers_count: number;
  international_transfers_total: number;
  international_transfers_total_display: string;
  round_amount_transactions_pct: number;
  dormant_periods_days: number;
  sudden_balance_spike: boolean;
  spike_amount_display: string;
}

export interface MyKadData {
  full_name: string;
  ic_number: string;
  date_of_birth: string;
  age: number;
  gender: string;
  address: string;
  citizenship: string;
  is_pep: boolean;
  pep_detail: string;
  is_sanctioned: boolean;
  sanction_detail: string;
  has_criminal_record: boolean;
  criminal_detail: string;
  is_bankrupt: boolean;
  bankruptcy_detail: string;
  address_matches_ssm: boolean;
  name_matches_ssm: boolean;
  photo_match_confidence: number;
  id_expiry_status: string;
}

export interface DirectorData {
  role: string;
  mykad: MyKadData;
}

export interface MerchantProfile {
  id: string;
  label: string;
  risk_level: "low" | "medium" | "high";
  description: string;
  expected_decision: "APPROVED" | "REJECTED" | "REVIEW";
  fraud_indicators: string[];
  ssm: SSMData;
  bank_statement: BankStatementData;
  directors: DirectorData[];
  resolution: {
    resolution_date: string;
    resolution_type: string;
    directors_present: number;
    directors_total: number;
    quorum_met: boolean;
    authorized_signatories: string;
    all_signatures_present: boolean;
    signatures_verified: number;
    signatures_total: number;
  };
}

/* ═══════════════════════════════════════════════════════════
   PROFILE 1 — CLEAN / LOW RISK
   Legitimate IT company, all checks pass
   ═══════════════════════════════════════════════════════════ */
const MERCHANT_CLEAN: MerchantProfile = {
  id: "clean-001",
  label: "✅ Tech Solutions Sdn Bhd — Clean",
  risk_level: "low",
  description: "Established IT company, healthy finances, all directors clean",
  expected_decision: "APPROVED",
  fraud_indicators: [],
  ssm: {
    registration_no: "202301012345",
    company_name: "Tech Solutions Sdn Bhd",
    company_type: "Private Limited (Sdn Bhd)",
    registration_date: "2023-03-15",
    business_status: "Active",
    registered_address: "Level 12, Menara TM, Jalan Pantai Baharu, 50672 Kuala Lumpur",
    nature_of_business: "Information Technology Services",
    paid_up_capital: 500000,
    paid_up_capital_display: "RM 500,000",
    annual_revenue: 3200000,
    annual_revenue_display: "RM 3,200,000",
    company_age_years: 3,
    is_active: true,
    has_adverse_records: false,
    previous_names: [],
    subsidiary_of: "",
  },
  bank_statement: {
    bank_name: "Maybank Berhad",
    account_number: "5621-4789-3201",
    account_holder: "Tech Solutions Sdn Bhd",
    statement_period: "Jan 2026 — Mar 2026",
    average_monthly_balance: 284500,
    average_monthly_balance_display: "RM 284,500",
    monthly_revenue_avg: 152000,
    monthly_revenue_avg_display: "RM 152,000",
    total_transactions_3mo: 347,
    largest_single_credit: 89000,
    largest_single_credit_display: "RM 89,000",
    largest_credit_description: "TechCorp Malaysia — Project Payment",
    negative_balance_incidents: 0,
    suspected_irregular_transactions: 0,
    irregular_transaction_details: "None detected",
    cash_deposit_ratio: 0.02,
    international_transfers_count: 3,
    international_transfers_total: 45000,
    international_transfers_total_display: "RM 45,000",
    round_amount_transactions_pct: 0.08,
    dormant_periods_days: 0,
    sudden_balance_spike: false,
    spike_amount_display: "",
  },
  directors: [
    {
      role: "Chairperson & Managing Director",
      mykad: {
        full_name: "Ahmad bin Ismail",
        ic_number: "901215-14-5678",
        date_of_birth: "1990-12-15",
        age: 35,
        gender: "Male (Lelaki)",
        address: "No 42, Jalan SS2/24, 47300 Petaling Jaya, Selangor",
        citizenship: "Malaysian (Warganegara)",
        is_pep: false,
        pep_detail: "",
        is_sanctioned: false,
        sanction_detail: "",
        has_criminal_record: false,
        criminal_detail: "",
        is_bankrupt: false,
        bankruptcy_detail: "",
        address_matches_ssm: true,
        name_matches_ssm: true,
        photo_match_confidence: 0.987,
        id_expiry_status: "Valid",
      },
    },
    {
      role: "Secretary",
      mykad: {
        full_name: "Siti Aminah binti Yusof",
        ic_number: "880430-10-6234",
        date_of_birth: "1988-04-30",
        age: 37,
        gender: "Female (Perempuan)",
        address: "Blk A-12-3, Residensi Harmoni, Jalan Kuching, 51200 KL",
        citizenship: "Malaysian (Warganegara)",
        is_pep: false,
        pep_detail: "",
        is_sanctioned: false,
        sanction_detail: "",
        has_criminal_record: false,
        criminal_detail: "",
        is_bankrupt: false,
        bankruptcy_detail: "",
        address_matches_ssm: true,
        name_matches_ssm: true,
        photo_match_confidence: 0.992,
        id_expiry_status: "Valid",
      },
    },
    {
      role: "Finance Director",
      mykad: {
        full_name: "Lim Wei Keat",
        ic_number: "850917-07-4412",
        date_of_birth: "1985-09-17",
        age: 40,
        gender: "Male (Lelaki)",
        address: "22, Jalan Taman Melawati, 53100 Kuala Lumpur",
        citizenship: "Malaysian (Warganegara)",
        is_pep: false,
        pep_detail: "",
        is_sanctioned: false,
        sanction_detail: "",
        has_criminal_record: false,
        criminal_detail: "",
        is_bankrupt: false,
        bankruptcy_detail: "",
        address_matches_ssm: true,
        name_matches_ssm: true,
        photo_match_confidence: 0.978,
        id_expiry_status: "Valid",
      },
    },
  ],
  resolution: {
    resolution_date: "2026-03-01",
    resolution_type: "Authorization to Open Bank Account",
    directors_present: 3,
    directors_total: 3,
    quorum_met: true,
    authorized_signatories: "Ahmad bin Ismail & Lim Wei Keat (joint)",
    all_signatures_present: true,
    signatures_verified: 3,
    signatures_total: 3,
  },
};

/* ═══════════════════════════════════════════════════════════
   PROFILE 2 — SHELL COMPANY / HIGH RISK
   Newly registered, no revenue, director has adverse records
   ═══════════════════════════════════════════════════════════ */
const MERCHANT_SHELL: MerchantProfile = {
  id: "fraud-shell-001",
  label: "🚨 Global Ventures Corp — Shell Company",
  risk_level: "high",
  description: "Recently registered company with no real revenue, suspicious cash deposits, sanctioned director",
  expected_decision: "REJECTED",
  fraud_indicators: [
    "Company registered less than 6 months ago",
    "Paid-up capital only RM 2 (minimum)",
    "No verifiable business revenue",
    "92% of deposits are cash — potential money laundering",
    "Director appears on international sanctions list",
    "Director address does not match SSM records",
    "Sudden RM 2.3M balance spike from unknown source",
    "Business address is a virtual office",
  ],
  ssm: {
    registration_no: "202601089901",
    company_name: "Global Ventures Trading Corp Sdn Bhd",
    company_type: "Private Limited (Sdn Bhd)",
    registration_date: "2026-01-08",
    business_status: "Active",
    registered_address: "Suite 88, Virtual Office Hub, Jalan Ampang, 50450 Kuala Lumpur",
    nature_of_business: "General Trading & Import/Export",
    paid_up_capital: 2,
    paid_up_capital_display: "RM 2",
    annual_revenue: 0,
    annual_revenue_display: "RM 0",
    company_age_years: 0,
    is_active: true,
    has_adverse_records: false,
    previous_names: ["Rapid Cash Holdings Sdn Bhd"],
    subsidiary_of: "",
  },
  bank_statement: {
    bank_name: "CIMB Bank Berhad",
    account_number: "8800-1234-5678",
    account_holder: "Global Ventures Trading Corp Sdn Bhd",
    statement_period: "Jan 2026 — Mar 2026",
    average_monthly_balance: 2300000,
    average_monthly_balance_display: "RM 2,300,000",
    monthly_revenue_avg: 0,
    monthly_revenue_avg_display: "RM 0",
    total_transactions_3mo: 12,
    largest_single_credit: 2300000,
    largest_single_credit_display: "RM 2,300,000",
    largest_credit_description: "Cash Deposit — Unknown Source",
    negative_balance_incidents: 0,
    suspected_irregular_transactions: 4,
    irregular_transaction_details: "4 large cash deposits totalling RM 2.3M with no corresponding invoices or business contracts",
    cash_deposit_ratio: 0.92,
    international_transfers_count: 0,
    international_transfers_total: 0,
    international_transfers_total_display: "RM 0",
    round_amount_transactions_pct: 0.83,
    dormant_periods_days: 45,
    sudden_balance_spike: true,
    spike_amount_display: "RM 2,300,000 deposited in cash over 3 days",
  },
  directors: [
    {
      role: "Sole Director",
      mykad: {
        full_name: "Vikram Raj a/l Subramaniam",
        ic_number: "780523-10-8891",
        date_of_birth: "1978-05-23",
        age: 47,
        gender: "Male (Lelaki)",
        address: "Lot 5, Kampung Baru Sungai Buloh, 47000 Selangor",
        citizenship: "Malaysian (Warganegara)",
        is_pep: false,
        pep_detail: "",
        is_sanctioned: true,
        sanction_detail: "Match found on BNM sanctions list — linked to money laundering investigation (Ref: BNM/AML/2025-0443)",
        has_criminal_record: true,
        criminal_detail: "Convicted — Commercial fraud (2019). Sentence: 2 years suspended.",
        is_bankrupt: false,
        bankruptcy_detail: "",
        address_matches_ssm: false,
        name_matches_ssm: true,
        photo_match_confidence: 0.82,
        id_expiry_status: "Valid",
      },
    },
  ],
  resolution: {
    resolution_date: "2026-01-10",
    resolution_type: "Authorization to Open Bank Account",
    directors_present: 1,
    directors_total: 1,
    quorum_met: true,
    authorized_signatories: "Vikram Raj a/l Subramaniam (sole)",
    all_signatures_present: true,
    signatures_verified: 1,
    signatures_total: 1,
  },
};

/* ═══════════════════════════════════════════════════════════
   PROFILE 3 — MEDIUM RISK / REVIEW
   Real business but some warning flags
   ═══════════════════════════════════════════════════════════ */
const MERCHANT_MEDIUM: MerchantProfile = {
  id: "review-001",
  label: "⚠️ Nusantara Exports — Review Needed",
  risk_level: "medium",
  description: "Operating business with some financial irregularities and a PEP-connected director",
  expected_decision: "REVIEW",
  fraud_indicators: [
    "One director is a Politically Exposed Person (PEP)",
    "3 negative balance incidents in the last 3 months",
    "High volume of international transfers (RM 890K)",
    "Business name recently changed",
    "35% of transactions are round amounts — unusual pattern",
  ],
  ssm: {
    registration_no: "201901056789",
    company_name: "Nusantara Exports & Trading Sdn Bhd",
    company_type: "Private Limited (Sdn Bhd)",
    registration_date: "2019-05-12",
    business_status: "Active",
    registered_address: "Lot 23, Kawasan Perindustrian Batu Caves, 68100 Selangor",
    nature_of_business: "Wholesale Trading & Export",
    paid_up_capital: 250000,
    paid_up_capital_display: "RM 250,000",
    annual_revenue: 8500000,
    annual_revenue_display: "RM 8,500,000",
    company_age_years: 7,
    is_active: true,
    has_adverse_records: false,
    previous_names: ["Asia Commodity House Sdn Bhd"],
    subsidiary_of: "",
  },
  bank_statement: {
    bank_name: "RHB Bank Berhad",
    account_number: "2145-6789-0012",
    account_holder: "Nusantara Exports & Trading Sdn Bhd",
    statement_period: "Jan 2026 — Mar 2026",
    average_monthly_balance: 420000,
    average_monthly_balance_display: "RM 420,000",
    monthly_revenue_avg: 710000,
    monthly_revenue_avg_display: "RM 710,000",
    total_transactions_3mo: 892,
    largest_single_credit: 320000,
    largest_single_credit_display: "RM 320,000",
    largest_credit_description: "Wire Transfer — PT Sumber Jaya Indonesia",
    negative_balance_incidents: 3,
    suspected_irregular_transactions: 2,
    irregular_transaction_details: "2 transactions with round amounts RM 500,000 to unverified accounts in Labuan",
    cash_deposit_ratio: 0.15,
    international_transfers_count: 47,
    international_transfers_total: 890000,
    international_transfers_total_display: "RM 890,000",
    round_amount_transactions_pct: 0.35,
    dormant_periods_days: 0,
    sudden_balance_spike: false,
    spike_amount_display: "",
  },
  directors: [
    {
      role: "Managing Director",
      mykad: {
        full_name: "Datuk Haji Razali bin Mohd Nor",
        ic_number: "680812-03-5567",
        date_of_birth: "1968-08-12",
        age: 57,
        gender: "Male (Lelaki)",
        address: "No 8, Jalan Duta, Taman Duta, 50480 Kuala Lumpur",
        citizenship: "Malaysian (Warganegara)",
        is_pep: true,
        pep_detail: "Former Member of Parliament (2008-2018). State Government Linked Company board member.",
        is_sanctioned: false,
        sanction_detail: "",
        has_criminal_record: false,
        criminal_detail: "",
        is_bankrupt: false,
        bankruptcy_detail: "",
        address_matches_ssm: true,
        name_matches_ssm: true,
        photo_match_confidence: 0.965,
        id_expiry_status: "Valid",
      },
    },
    {
      role: "Executive Director",
      mykad: {
        full_name: "Norazlina binti Abdullah",
        ic_number: "820115-08-6234",
        date_of_birth: "1982-01-15",
        age: 44,
        gender: "Female (Perempuan)",
        address: "B-22-5, Menara Sri Damansara, 52200 Kuala Lumpur",
        citizenship: "Malaysian (Warganegara)",
        is_pep: false,
        pep_detail: "",
        is_sanctioned: false,
        sanction_detail: "",
        has_criminal_record: false,
        criminal_detail: "",
        is_bankrupt: false,
        bankruptcy_detail: "",
        address_matches_ssm: true,
        name_matches_ssm: true,
        photo_match_confidence: 0.981,
        id_expiry_status: "Valid",
      },
    },
  ],
  resolution: {
    resolution_date: "2026-02-20",
    resolution_type: "Authorization to Open Bank Account",
    directors_present: 2,
    directors_total: 2,
    quorum_met: true,
    authorized_signatories: "Datuk Haji Razali bin Mohd Nor & Norazlina binti Abdullah (joint)",
    all_signatures_present: true,
    signatures_verified: 2,
    signatures_total: 2,
  },
};

/* ═══════════════════════════════════════════════════════════
   PROFILE 4 — IDENTITY FRAUD / HIGH RISK
   Fake documents, bankrupt director, name mismatches
   ═══════════════════════════════════════════════════════════ */
const MERCHANT_IDENTITY_FRAUD: MerchantProfile = {
  id: "fraud-identity-001",
  label: "🚨 Prestige Holdings — Identity Fraud",
  risk_level: "high",
  description: "Forged SSM details, bankrupt director using alias, document name mismatches",
  expected_decision: "REJECTED",
  fraud_indicators: [
    "SSM registration number does not exist in registry",
    "Company name on bank statement does not match SSM certificate",
    "Director is an undischarged bankrupt",
    "MyKad photo match confidence is very low (54%) — suspected fake ID",
    "Director's name on MyKad does not match SSM director listing",
    "Board resolution has only 1 of 2 required signatures",
    "Bank statement shows account opened just 2 weeks ago",
  ],
  ssm: {
    registration_no: "199900000001",
    company_name: "Prestige International Holdings Sdn Bhd",
    company_type: "Private Limited (Sdn Bhd)",
    registration_date: "2020-08-01",
    business_status: "Active",
    registered_address: "45A, Jalan Sultan Ismail, 50250 Kuala Lumpur",
    nature_of_business: "Investment Holding & Consulting",
    paid_up_capital: 1000000,
    paid_up_capital_display: "RM 1,000,000",
    annual_revenue: 1200000,
    annual_revenue_display: "RM 1,200,000",
    company_age_years: 5,
    is_active: false,
    has_adverse_records: true,
    previous_names: [],
    subsidiary_of: "",
  },
  bank_statement: {
    bank_name: "Hong Leong Bank Berhad",
    account_number: "3001-5567-8900",
    account_holder: "Prestige Intl Holdings Sdn Bhd",
    statement_period: "Feb 2026 — Mar 2026",
    average_monthly_balance: 15000,
    average_monthly_balance_display: "RM 15,000",
    monthly_revenue_avg: 8000,
    monthly_revenue_avg_display: "RM 8,000",
    total_transactions_3mo: 23,
    largest_single_credit: 12000,
    largest_single_credit_display: "RM 12,000",
    largest_credit_description: "Transfer from personal account",
    negative_balance_incidents: 1,
    suspected_irregular_transactions: 0,
    irregular_transaction_details: "None detected",
    cash_deposit_ratio: 0.45,
    international_transfers_count: 0,
    international_transfers_total: 0,
    international_transfers_total_display: "RM 0",
    round_amount_transactions_pct: 0.52,
    dormant_periods_days: 0,
    sudden_balance_spike: false,
    spike_amount_display: "",
  },
  directors: [
    {
      role: "Director",
      mykad: {
        full_name: "Mohd Faizal bin Hassan",
        ic_number: "830622-01-4455",
        date_of_birth: "1983-06-22",
        age: 42,
        gender: "Male (Lelaki)",
        address: "Lot 12, Taman Sentosa, 80150 Johor Bahru, Johor",
        citizenship: "Malaysian (Warganegara)",
        is_pep: false,
        pep_detail: "",
        is_sanctioned: false,
        sanction_detail: "",
        has_criminal_record: false,
        criminal_detail: "",
        is_bankrupt: true,
        bankruptcy_detail: "Undischarged bankrupt since 2022. Case ref: MdI/BKR/2022-1187. Cannot serve as company director.",
        address_matches_ssm: false,
        name_matches_ssm: false,
        photo_match_confidence: 0.54,
        id_expiry_status: "Valid",
      },
    },
    {
      role: "Director",
      mykad: {
        full_name: "Chen Mei Ling",
        ic_number: "790310-14-6678",
        date_of_birth: "1979-03-10",
        age: 47,
        gender: "Female (Perempuan)",
        address: "Unit 5-3, Kondominium Aman, Jalan Ipoh, 51200 KL",
        citizenship: "Malaysian (Warganegara)",
        is_pep: false,
        pep_detail: "",
        is_sanctioned: false,
        sanction_detail: "",
        has_criminal_record: false,
        criminal_detail: "",
        is_bankrupt: false,
        bankruptcy_detail: "",
        address_matches_ssm: true,
        name_matches_ssm: true,
        photo_match_confidence: 0.96,
        id_expiry_status: "Valid",
      },
    },
  ],
  resolution: {
    resolution_date: "2026-03-05",
    resolution_type: "Authorization to Open Bank Account",
    directors_present: 1,
    directors_total: 2,
    quorum_met: false,
    authorized_signatories: "Mohd Faizal bin Hassan (sole — missing 2nd signature)",
    all_signatures_present: false,
    signatures_verified: 1,
    signatures_total: 2,
  },
};

/* ═══════════════════════════════════════════════════════════
   PROFILE 5 — CLEAN / ESTABLISHED BUSINESS
   Long-running F&B company, excellent track record
   ═══════════════════════════════════════════════════════════ */
const MERCHANT_CLEAN_2: MerchantProfile = {
  id: "clean-002",
  label: "✅ Warisan Rasa F&B — Established",
  risk_level: "low",
  description: "Well-established restaurant chain, 12-year track record, strong financials",
  expected_decision: "APPROVED",
  fraud_indicators: [],
  ssm: {
    registration_no: "201401034567",
    company_name: "Warisan Rasa Food & Beverage Sdn Bhd",
    company_type: "Private Limited (Sdn Bhd)",
    registration_date: "2014-06-20",
    business_status: "Active",
    registered_address: "No 15, Jalan Telawi 3, Bangsar, 59100 Kuala Lumpur",
    nature_of_business: "Food & Beverage / Restaurant Chain",
    paid_up_capital: 2000000,
    paid_up_capital_display: "RM 2,000,000",
    annual_revenue: 18500000,
    annual_revenue_display: "RM 18,500,000",
    company_age_years: 12,
    is_active: true,
    has_adverse_records: false,
    previous_names: [],
    subsidiary_of: "",
  },
  bank_statement: {
    bank_name: "Public Bank Berhad",
    account_number: "3187-4520-6789",
    account_holder: "Warisan Rasa Food & Beverage Sdn Bhd",
    statement_period: "Jan 2026 — Mar 2026",
    average_monthly_balance: 1250000,
    average_monthly_balance_display: "RM 1,250,000",
    monthly_revenue_avg: 1540000,
    monthly_revenue_avg_display: "RM 1,540,000",
    total_transactions_3mo: 2847,
    largest_single_credit: 210000,
    largest_single_credit_display: "RM 210,000",
    largest_credit_description: "GrabFood Malaysia — Monthly Settlement",
    negative_balance_incidents: 0,
    suspected_irregular_transactions: 0,
    irregular_transaction_details: "None detected",
    cash_deposit_ratio: 0.28,
    international_transfers_count: 2,
    international_transfers_total: 18000,
    international_transfers_total_display: "RM 18,000",
    round_amount_transactions_pct: 0.05,
    dormant_periods_days: 0,
    sudden_balance_spike: false,
    spike_amount_display: "",
  },
  directors: [
    {
      role: "Managing Director & Founder",
      mykad: {
        full_name: "Zainab binti Othman",
        ic_number: "750420-02-5534",
        date_of_birth: "1975-04-20",
        age: 50,
        gender: "Female (Perempuan)",
        address: "No 8, Lorong Maarof, Bangsar, 59000 Kuala Lumpur",
        citizenship: "Malaysian (Warganegara)",
        is_pep: false,
        pep_detail: "",
        is_sanctioned: false,
        sanction_detail: "",
        has_criminal_record: false,
        criminal_detail: "",
        is_bankrupt: false,
        bankruptcy_detail: "",
        address_matches_ssm: true,
        name_matches_ssm: true,
        photo_match_confidence: 0.995,
        id_expiry_status: "Valid",
      },
    },
    {
      role: "Operations Director",
      mykad: {
        full_name: "Muhammad Irfan bin Zainab",
        ic_number: "960815-14-7789",
        date_of_birth: "1996-08-15",
        age: 29,
        gender: "Male (Lelaki)",
        address: "No 8, Lorong Maarof, Bangsar, 59000 Kuala Lumpur",
        citizenship: "Malaysian (Warganegara)",
        is_pep: false,
        pep_detail: "",
        is_sanctioned: false,
        sanction_detail: "",
        has_criminal_record: false,
        criminal_detail: "",
        is_bankrupt: false,
        bankruptcy_detail: "",
        address_matches_ssm: true,
        name_matches_ssm: true,
        photo_match_confidence: 0.988,
        id_expiry_status: "Valid",
      },
    },
  ],
  resolution: {
    resolution_date: "2026-02-15",
    resolution_type: "Authorization to Open Bank Account",
    directors_present: 2,
    directors_total: 2,
    quorum_met: true,
    authorized_signatories: "Zainab binti Othman & Muhammad Irfan bin Zainab (joint)",
    all_signatures_present: true,
    signatures_verified: 2,
    signatures_total: 2,
  },
};

/* ═══════════════════════════════════════════════════════════
   EXPORTS
   ═══════════════════════════════════════════════════════════ */
export const MERCHANT_PROFILES: MerchantProfile[] = [
  MERCHANT_CLEAN,
  MERCHANT_SHELL,
  MERCHANT_MEDIUM,
  MERCHANT_IDENTITY_FRAUD,
  MERCHANT_CLEAN_2,
];

/* ── Rule fields that can be used in the Fraud Sentinel rule builder ── */
export const RULE_FIELDS = {
  ssm: [
    { field: "ssm.company_age_years", label: "Company Age (years)", type: "number" },
    { field: "ssm.paid_up_capital", label: "Paid-up Capital (RM)", type: "number" },
    { field: "ssm.is_active", label: "SSM Active Status", type: "boolean" },
    { field: "ssm.has_adverse_records", label: "Has Adverse Records", type: "boolean" },
    { field: "ssm.business_status", label: "Business Status", type: "string" },
    { field: "ssm.annual_revenue", label: "Annual Revenue (RM)", type: "number" },
  ],
  bank_statement: [
    { field: "bank.average_monthly_balance", label: "Avg Monthly Balance (RM)", type: "number" },
    { field: "bank.negative_balance_incidents", label: "Negative Balance Incidents", type: "number" },
    { field: "bank.suspected_irregular_transactions", label: "Irregular Transactions Count", type: "number" },
    { field: "bank.cash_deposit_ratio", label: "Cash Deposit Ratio", type: "number" },
    { field: "bank.international_transfers_total", label: "International Transfers Total (RM)", type: "number" },
    { field: "bank.round_amount_transactions_pct", label: "Round Amount Transactions %", type: "number" },
    { field: "bank.sudden_balance_spike", label: "Sudden Balance Spike", type: "boolean" },
    { field: "bank.dormant_periods_days", label: "Dormant Period (days)", type: "number" },
    { field: "bank.total_transactions_3mo", label: "Total Transactions (3mo)", type: "number" },
  ],
  directors: [
    { field: "director.is_pep", label: "Is Politically Exposed Person", type: "boolean" },
    { field: "director.is_sanctioned", label: "Is Sanctioned", type: "boolean" },
    { field: "director.has_criminal_record", label: "Has Criminal Record", type: "boolean" },
    { field: "director.is_bankrupt", label: "Is Bankrupt", type: "boolean" },
    { field: "director.address_matches_ssm", label: "Address Matches SSM", type: "boolean" },
    { field: "director.name_matches_ssm", label: "Name Matches SSM", type: "boolean" },
    { field: "director.photo_match_confidence", label: "Photo Match Confidence", type: "number" },
  ],
  resolution: [
    { field: "resolution.quorum_met", label: "Quorum Met", type: "boolean" },
    { field: "resolution.all_signatures_present", label: "All Signatures Present", type: "boolean" },
  ],
};
