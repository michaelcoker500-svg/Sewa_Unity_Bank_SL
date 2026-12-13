// Sewa Unity Bank Comprehensive Data Store & Fallback Mock Data

export const INITIAL_USER_ACCOUNTS = {
  customer: {
    id: 'usr_cust_101',
    name: 'Aminata Sesay',
    email: 'aminata.sesay@example.com',
    role: 'customer',
    accountNumber: 'SUB-4089-2291',
    accountType: 'Premier Savings & Salary Account',
    balance: 45280.50,
    currency: 'SLE',
    joinedDate: '2024-03-15',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    phone: '+232 76 543 210',
    address: '14 Wilburforce Street, Freetown',
    kycVerified: true,
  },
  staff: {
    id: 'usr_stf_202',
    name: 'David Koroma',
    email: 'd.koroma@sewaunitybank.sl',
    role: 'staff',
    department: 'Credit & Risk Compliance',
    title: 'Senior Banking Officer',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80',
    assignedReviews: 12,
  },
  admin: {
    id: 'usr_adm_303',
    name: 'Dr. Mariama Bangura',
    email: 'admin@sewaunitybank.sl',
    role: 'admin',
    department: 'Executive Systems & Security',
    title: 'Head of Digital Transformation',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    accessLevel: 'Super Administrator',
  }
};

export const INITIAL_TRANSACTIONS = [
  { id: 'tx_001', date: '2026-12-10', description: 'Salary Deposit - Sierra Mining Corp', category: 'Income', amount: 12500.00, type: 'credit', status: 'Completed' },
  { id: 'tx_002', date: '2026-12-08', description: 'SME Loan EMI Payment #04', category: 'Loans', amount: -1450.00, type: 'debit', status: 'Completed' },
  { id: 'tx_003', date: '2026-12-05', description: 'POS Purchase - Supermarket Freetown', category: 'Shopping', amount: -380.20, type: 'debit', status: 'Completed' },
  { id: 'tx_004', date: '2026-12-01', description: 'Interest Credit - High Yield Savings', category: 'Interest', amount: 245.50, type: 'credit', status: 'Completed' },
  { id: 'tx_005', date: '2026-11-28', description: 'ATM Cash Withdrawal - HQ Branch', category: 'Cash', amount: -500.00, type: 'debit', status: 'Completed' },
];

export const BANKING_PRODUCTS = [
  {
    id: 'prod_01',
    name: 'Sewa Flexi Savings Account',
    category: 'Savings',
    type: 'Customer',
    interestRate: '8.5% p.a.',
    minBalance: 'SLE 100',
    description: 'High-interest daily savings account with zero maintenance fee and instant digital withdrawal access.',
    features: ['Calculated daily, paid monthly', 'Free mobile banking access', 'Free debit card issuance', 'No withdrawal penalties'],
    eligibility: 'Resident adults with valid National ID/Passport & proof of address.',
    status: 'Active'
  },
  {
    id: 'prod_02',
    name: 'Unity Personal Growth Loan',
    category: 'Personal Loans',
    type: 'Customer',
    interestRate: '12.0% p.a. (Fixed)',
    maxAmount: 'SLE 250,000',
    tenure: '6 to 60 Months',
    description: 'Unsecured personal loan for medical, education, home renovations, or personal milestones.',
    features: ['Quick 48-hour processing', 'No collateral for up to SLE 50,000', 'Flexible repayment schedule', 'Competitive fixed rate'],
    eligibility: 'Salaried individuals with at least 6 months employment proof.',
    status: 'Active'
  },
  {
    id: 'prod_03',
    name: 'SME Business Boost Credit',
    category: 'SME Loans',
    type: 'Business',
    interestRate: '11.5% p.a.',
    maxAmount: 'SLE 1,500,000',
    tenure: '12 to 84 Months',
    description: 'Tailored financing for small and medium enterprises to expand operations, purchase equipment, or cover working capital.',
    features: ['Structured cash-flow repayments', 'Grace period up to 6 months', 'Dedicated SME Relationship Officer', 'Equipment financing options'],
    eligibility: 'Registered business operating for at least 12 months with bank statements.',
    status: 'Active'
  },
  {
    id: 'prod_04',
    name: 'Sewa Unity Term Deposit Guarantee',
    category: 'Fixed Deposits',
    type: 'Investment',
    interestRate: '13.5% p.a.',
    minBalance: 'SLE 5,000',
    tenure: '3, 6, 12, 24 Months',
    description: 'Guaranteed high returns on fixed capital investments with tiered rate structures.',
    features: ['Principal 100% guaranteed', 'Auto-rollover facility', 'Premature withdrawal options', 'Loan against deposit up to 90%'],
    eligibility: 'Open to individuals, joint account holders, and registered entities.',
    status: 'Active'
  },
  {
    id: 'prod_05',
    name: 'Unity Corporate Current Account',
    category: 'Current Accounts',
    type: 'Corporate',
    interestRate: '0.0%',
    minBalance: 'SLE 1,000',
    description: 'Feature-packed transactional account for daily business cash flow, cheque processing, and bulk payroll.',
    features: ['Unlimited cheque transactions', 'Bulk payroll upload portal', 'Multi-user approval matrix', 'Dedicated corporate manager'],
    eligibility: 'Registered partnerships, LLCs, NGOs, and government institutions.',
    status: 'Active'
  }
];

export const BANKING_FEES = [
  { id: 'fee_01', category: 'Account Maintenance', service: 'Personal Savings Account Maintenance', fee: 'FREE', condition: 'Minimum balance of SLE 100 maintained', status: 'Active' },
  { id: 'fee_02', category: 'Account Maintenance', service: 'Corporate Current Account Ledger Fee', fee: 'SLE 15 / month', condition: 'Standard charge per account', status: 'Active' },
  { id: 'fee_03', category: 'Cards & Digital Banking', service: 'Visa Debit Card Issuance', fee: 'SLE 50 (One-time)', condition: 'Waived for Premier tier accounts', status: 'Active' },
  { id: 'fee_04', category: 'Cards & Digital Banking', service: 'ATM Cash Withdrawal (Sewa Unity ATM)', fee: 'FREE', condition: 'Unlimited transactions', status: 'Active' },
  { id: 'fee_05', category: 'Cards & Digital Banking', service: 'ATM Cash Withdrawal (Other Local Bank)', fee: 'SLE 5 / withdrawal', condition: 'Standard inter-bank fee', status: 'Active' },
  { id: 'fee_06', category: 'Transfers & Payments', service: 'Domestic RTGS Wire Transfer', fee: 'SLE 20 per transaction', condition: 'Flat rate under SLE 100,000', status: 'Active' },
  { id: 'fee_07', category: 'Transfers & Payments', service: 'International SWIFT Outward Transfer', fee: '0.5% (Min SLE 150)', condition: 'Plus actual SWIFT correspondent fees', status: 'Active' },
  { id: 'fee_08', category: 'Loans & Credit', service: 'Personal Loan Application Fee', fee: '1.0% of principal', condition: 'Deducted upon loan disbursement', status: 'Active' },
  { id: 'fee_09', category: 'Loans & Credit', service: 'SME Loan Processing & Appraisal', fee: '1.5% of principal', condition: 'Covers legal search & property valuation', status: 'Active' },
];

export const INITIAL_CHAT_SESSIONS = [
  {
    id: 'chat_session_101',
    title: 'SME Loan Requirements & Interest Rates',
    date: '2026-12-11T14:30:00Z',
    messagesCount: 4,
    preview: 'What documents do I need for an SME business boost credit line?'
  },
  {
    id: 'chat_session_102',
    title: 'Personal Loan EMI Calculation',
    date: '2026-12-09T10:15:00Z',
    messagesCount: 6,
    preview: 'If I borrow SLE 50,000 for 24 months, what is my monthly repayment?'
  },
  {
    id: 'chat_session_103',
    title: 'Savings Account Yield & Charges',
    date: '2026-12-04T16:45:00Z',
    messagesCount: 3,
    preview: 'Are there any maintenance fees on Sewa Flexi Savings?'
  }
];

export const DEMO_CHAT_RESPONSES = {
  sme: {
    answer: `To apply for the **SME Business Boost Credit** at Sewa Unity Bank, you will need to submit the following mandatory documentation:

1. **Business Registration & Certificate of Incorporation** (or Business Name registration).
2. **12 Months Audited Financial Statements** or official bank account statements.
3. **Tax Clearance Certificate** issued within the current financial year.
4. **Valid Identification** (National ID Card or Passport) of company directors/owners.
5. **Board Resolution** authorizing the credit application (for corporate entities).

Our SME Business Boost Credit offers competitive rates starting at **11.5% p.a.** with flexible tenures from 12 to 84 months.`,
    citations: [
      {
        documentName: 'Sewa Unity Bank Credit & Lending Policy Guidelines (2026)',
        section: 'Section 4.2 - Commercial & SME Lending Documentation Protocol',
        page: 18,
        snippet: 'All SME loans exceeding SLE 100,000 require 12 months audited records, valid tax clearance, and certified business registration copies.',
        confidence: '98.4%'
      },
      {
        documentName: 'SME Business Boost Product Circular v2.4',
        section: 'Section 2.1 - Interest Rate Schedule & Tenures',
        page: 4,
        snippet: 'Base rate for qualified SMEs is fixed at 11.5% per annum subject to risk classification tier A and B.',
        confidence: '96.2%'
      }
    ],
    suggestions: [
      'Calculate monthly EMI for SLE 200,000 SME loan',
      'What collateral is accepted for SME loans?',
      'How long does the loan approval take?'
    ]
  },
  personal: {
    answer: `For a **Unity Personal Growth Loan** of **SLE 50,000** over **24 months** at our standard rate of **12.0% p.a.**:

- **Estimated Monthly EMI**: **SLE 2,353.67**
- **Total Interest Payable**: **SLE 6,488.08**
- **Total Repayment Amount**: **SLE 56,488.08**
- **Processing Fee (1%)**: **SLE 500.00**

You do not require collateral for loan amounts up to SLE 50,000 if you have a regular salary account with Sewa Unity Bank.`,
    citations: [
      {
        documentName: 'Personal Loans & Retail Products Handbook (2026)',
        section: 'Section 3.1 - Unsecured Personal Growth Loans',
        page: 12,
        snippet: 'Unsecured salary-backed loans up to SLE 50,000 carry a standard 12.0% APR with maximum tenure of 36 months.',
        confidence: '99.1%'
      },
      {
        documentName: 'Sewa Unity Fee Schedule Q4 2026',
        section: 'Retail Credit Service Charges',
        page: 7,
        snippet: 'Personal loan processing fee is 1.0% of approved principal, deducted at disbursement.',
        confidence: '97.5%'
      }
    ],
    suggestions: [
      'Can I repay my personal loan early without penalty?',
      'How do I apply online for a personal loan?',
      'What is the maximum amount I can borrow?'
    ]
  },
  savings: {
    answer: `The **Sewa Flexi Savings Account** has **ZERO monthly account maintenance fees** provided you maintain a minimum daily balance of **SLE 100**.

Key highlights of the account include:
- **Interest Rate**: **8.5% per annum**, calculated daily and credited monthly.
- **Free Services**: Free mobile app banking, SMS transaction alerts, and first Visa debit card issuance.
- **Withdrawal Limits**: No restrictions or penalties on withdrawals.`,
    citations: [
      {
        documentName: 'Sewa Unity Bank Account Master Tariffs (2026)',
        section: 'Section 1.1 - Retail Savings & Deposit Accounts',
        page: 3,
        snippet: 'Sewa Flexi Savings Account incurs zero maintenance fee when minimum daily balance of SLE 100 is maintained.',
        confidence: '99.8%'
      }
    ],
    suggestions: [
      'Compare Flexi Savings vs Fixed Term Deposit rates',
      'How is daily interest calculated?',
      'How do I set up automatic monthly savings?'
    ]
  },
  default: {
    answer: `Thank you for asking Sewa Unity Bank AI Assistant. 

Sewa Unity Bank is Sierra Leone's leading community and commercial banking institution, dedicated to transparent, accessible financial services.

I can assist you with:
1. **Personal Loans & SME Credit Calculators**
2. **Savings & Term Deposit Rates**
3. **Fee Schedules & Transaction Charges**
4. **Document Requirements for Opening Accounts & Credit Facilities**
5. **Branch Locations & Digital Banking Support**

What specific topic or banking service would you like to explore today?`,
    citations: [
      {
        documentName: 'Sewa Unity Bank Customer Service Charter',
        section: 'Section 1 - Bank Profile & Core Offerings',
        page: 2,
        snippet: 'Sewa Unity Bank provides personal, SME, and commercial financial solutions backed by secure digital AI assistance.',
        confidence: '95.0%'
      }
    ],
    suggestions: [
      'What are the current term deposit interest rates?',
      'How do I open an SME account?',
      'Show me the full schedule of banking fees'
    ]
  }
};

export const STAFF_DOCUMENTS = [
  {
    id: 'doc_101',
    title: 'Credit Risk & Loan Assessment Guidelines 2026',
    category: 'Policy Document',
    version: 'v2.3',
    uploadedBy: 'Mariama Bangura (Risk Officer)',
    uploadDate: '2026-11-20',
    fileSize: '4.2 MB',
    status: 'Approved & Indexed',
    pageCount: 48,
    chunksCount: 192,
    embeddingStatus: 'Completed (pgvector)',
    reviewNotes: 'Verified compliance with Central Bank Regulatory Notice 2026-04.',
    targetAudience: 'Credit Officers & Branch Managers'
  },
  {
    id: 'doc_102',
    title: 'SME Micro-Financing Product Matrix Q4',
    category: 'Product Guide',
    version: 'v1.4',
    uploadedBy: 'David Koroma (SME Desk)',
    uploadDate: '2026-12-01',
    fileSize: '2.8 MB',
    status: 'Approved & Indexed',
    pageCount: 22,
    chunksCount: 88,
    embeddingStatus: 'Completed (pgvector)',
    reviewNotes: 'Updated minimum turnover criteria for agricultural SMEs.',
    targetAudience: 'Relationship Managers'
  },
  {
    id: 'doc_103',
    title: 'Customer Data Protection & AML Protocol',
    category: 'Compliance Circular',
    version: 'v3.0',
    uploadedBy: 'Kofi Mensah (Compliance Officer)',
    uploadDate: '2026-12-05',
    fileSize: '6.1 MB',
    status: 'Under Review',
    pageCount: 65,
    chunksCount: 260,
    embeddingStatus: 'Processing (75%)',
    reviewNotes: 'Awaiting legal approval for section 5.2 on third-party verification.',
    targetAudience: 'All Bank Staff'
  },
  {
    id: 'doc_104',
    title: 'Foreign Exchange & SWIFT Transfer Standard Tariffs',
    category: 'Fee Schedule',
    version: 'v1.0',
    uploadedBy: 'Aminata Turay (Operations)',
    uploadDate: '2026-12-08',
    fileSize: '1.5 MB',
    status: 'Draft',
    pageCount: 14,
    chunksCount: 42,
    embeddingStatus: 'Pending Ingestion',
    reviewNotes: 'Draft version uploaded for annual fee review.',
    targetAudience: 'Operations & Treasury'
  }
];

export const UNANSWERED_QUESTIONS = [
  {
    id: 'uq_001',
    query: 'Does Sewa Unity Bank support letter of credit (LC) for timber export financing?',
    frequency: 18,
    category: 'Trade Finance',
    lastAsked: '2026-12-11 16:20',
    status: 'Unresolved',
    suggestedDoc: 'Trade Finance Circular 2025'
  },
  {
    id: 'uq_002',
    query: 'What is the grace period for agricultural loan default due to climate impact?',
    frequency: 14,
    category: 'Credit Policy',
    lastAsked: '2026-12-10 11:45',
    status: 'In Review',
    suggestedDoc: 'Agri-Lending Policy v2'
  },
  {
    id: 'uq_003',
    query: 'Can non-resident Sierra Leoneans open a USD dollar account online without physical visit?',
    frequency: 25,
    category: 'Diaspora Banking',
    lastAsked: '2026-12-09 09:30',
    status: 'Unresolved',
    suggestedDoc: 'Diaspora Onboarding SOP'
  }
];

export const KNOWLEDGE_GAPS = [
  { topic: 'Trade Finance & SWIFT LC', queriesCount: 42, gapSeverity: 'High', coverage: '35%' },
  { topic: 'Diaspora Account Opening', queriesCount: 38, gapSeverity: 'High', coverage: '48%' },
  { topic: 'Agricultural Emergency Relief Loans', queriesCount: 27, gapSeverity: 'Medium', coverage: '62%' },
  { topic: 'Digital Wallet Integration (Orange Money / Africell)', queriesCount: 19, gapSeverity: 'Low', coverage: '75%' }
];

export const USERS_LIST = [
  { id: 'usr_cust_101', name: 'Aminata Sesay', email: 'aminata.sesay@example.com', role: 'Customer', status: 'Active', created: '2024-03-15', lastLogin: '2026-12-12 08:30' },
  { id: 'usr_stf_202', name: 'David Koroma', email: 'd.koroma@sewaunitybank.sl', role: 'Staff', status: 'Active', created: '2023-11-01', lastLogin: '2026-12-12 09:14' },
  { id: 'usr_adm_303', name: 'Dr. Mariama Bangura', email: 'admin@sewaunitybank.sl', role: 'Admin', status: 'Active', created: '2023-01-10', lastLogin: '2026-12-12 09:45' },
  { id: 'usr_cust_104', name: 'John Kanu', email: 'john.kanu@gmail.com', role: 'Customer', status: 'Active', created: '2025-05-20', lastLogin: '2026-12-11 17:22' },
  { id: 'usr_stf_205', name: 'Kofi Mensah', email: 'k.mensah@sewaunitybank.sl', role: 'Staff', status: 'Active', created: '2024-01-12', lastLogin: '2026-12-10 14:05' },
  { id: 'usr_cust_106', name: 'Fatu Kamara', email: 'fatu.kamara@yahoo.com', role: 'Customer', status: 'Pending Verification', created: '2026-12-10', lastLogin: '2026-12-10 10:11' }
];

export const AUDIT_LOGS = [
  { id: 'log_801', timestamp: '2026-12-12 09:45:12', user: 'admin@sewaunitybank.sl', action: 'Update System Settings', resource: 'AI Model Parameters', ip: '197.214.52.10', status: 'Success' },
  { id: 'log_802', timestamp: '2026-12-12 09:14:02', user: 'd.koroma@sewaunitybank.sl', action: 'Upload Document', resource: 'SME Micro-Financing Product Matrix Q4', ip: '197.214.52.14', status: 'Success' },
  { id: 'log_803', timestamp: '2026-12-12 08:30:55', user: 'aminata.sesay@example.com', action: 'User Sign In', resource: 'Auth Service', ip: '102.89.43.18', status: 'Success' },
  { id: 'log_804', timestamp: '2026-12-11 23:12:04', user: 'unknown@external.org', action: 'Failed Admin Auth Attempt', resource: 'Admin Gateway', ip: '185.220.101.5', status: 'Blocked (Failed Auth)' },
  { id: 'log_805', timestamp: '2026-12-11 18:40:19', user: 'admin@sewaunitybank.sl', action: 'Publish Fee Schedule', resource: 'Banking Fees Schedule Q4', ip: '197.214.52.10', status: 'Success' }
];

export const SECURITY_EVENTS = [
  { id: 'sec_01', timestamp: '2026-12-11 23:12:04', event: 'Multiple Failed Login Attempts', severity: 'High', sourceIp: '185.220.101.5', actionTaken: 'IP Temporarily Rate-Limited', status: 'Investigated' },
  { id: 'sec_02', timestamp: '2026-12-10 04:15:30', event: 'Anomalous Bulk Document Query', severity: 'Medium', sourceIp: '197.214.58.90', actionTaken: 'Triggered CAPTCHA Challenge', status: 'Resolved' },
  { id: 'sec_03', timestamp: '2026-12-08 14:00:12', event: 'Unusual API Request Burst', severity: 'Low', sourceIp: '102.89.20.11', actionTaken: 'Throttled to 30 req/min', status: 'Resolved' }
];

export const samplePrompts = [
  { id: 1, text: 'What is the minimum deposit for a Flexi Savings Account?', category: 'Savings' },
  { id: 2, text: 'What documents do I need for an SME Commercial Business Loan?', category: 'Loans' },
  { id: 3, text: 'What are the current wire transfer fees for international transfers?', category: 'Fees' },
  { id: 4, text: 'How is interest calculated on fixed deposits?', category: 'Investments' }
];

export const SYSTEM_SETTINGS = {
  appName: 'Sewa Unity Bank AI Assistant',
  aiModel: 'BankWise RAG v3.2 (FastAPI + Supabase Vector)',
  temperature: 0.2,
  maxTokenLimit: 2048,
  confidenceThreshold: 0.85,
  citationRequired: true,
  maintenanceMode: false,
  systemNotice: 'Welcome to Sewa Unity Bank Digital Portal. All queries are audited for quality and security.',
  supabaseStatus: 'Connected (Vector Extension Enabled)'
};
