export type ContractCategory = "CLIENT" | "EMPLOYEE";

export type ContractStatus =
  | "DRAFT"
  | "INTERNAL_REVIEW"
  | "PENDING_CLIENT_REVIEW"
  | "PENDING_EMPLOYEE_REVIEW"
  | "AWAITING_SIGNATURE"
  | "ACTIVE"
  | "REJECTED"
  | "EXPIRED"
  | "TERMINATED"
  | "CANCELLED"
  | "ARCHIVED";

export interface ScopeItem {
  id: string;
  moduleName: string;
  description: string;
  deliverables: string;
  included: boolean;
  estimatedCompletion: string;
}

export interface PaymentMilestone {
  id: string;
  name: string;
  description: string;
  percentage: number;
  amount: number;
  dueDate: string;
  status: "PENDING" | "PAID";
}

export interface ResponsibilityItem {
  id: string;
  title: string;
  description: string;
  department: string;
  deliverables: string;
}

export interface ClientAgreementData {
  // Section A
  agreementDate: string;
  companyLegalName: string;
  companyBrandName: string;
  companyAddress: string;
  companyRepresentative: string;
  clientLegalName: string;
  clientContactPerson: string;
  clientEmail: string;
  clientPhone: string;
  clientAddress: string;
  // Section B
  tenantId: string;
  projectId: string;
  projectName: string;
  projectCategory: string;
  projectDescription: string;
  businessRequirements: string;
  expectedDeliverables: string;
  // Section C
  scopeItems: ScopeItem[];
  outOfScope: string;
  // Section D
  techFrontend: string;
  techBackend: string;
  techDatabase: string;
  techHosting: string;
  techApis: string;
  techTools: string;
  // Section E
  startDate: string;
  uiuxDate: string;
  devDate: string;
  testingPeriod: string;
  finalDeliveryDate: string;
  estimatedDuration: string;
  // Section F
  totalCost: number;
  currency: string;
  taxPercent: number;
  discount: number;
  finalPayable: number;
  paymentMethod: string;
  paymentTerms: string;
  milestones: PaymentMilestone[];
  // Section G
  includedRevisions: number;
  additionalRevisionCharge: string;
  changeRequestProcess: string;
  additionalFeatureCharges: string;
  timelineExtensionConditions: string;
  // Section H
  testingResponsibilities: string;
  bugFixingProcess: string;
  clientReviewPeriod: string;
  acceptanceConditions: string;
  // Section I
  sourceCodeOwnership: string;
  designOwnership: string;
  thirdPartyLicenses: string;
  ipTransferConditions: string;
  confidentialityClause: string;
  dataProtectionClause: string;
  // Section J
  freeSupportPeriod: string;
  warrantyPeriod: string;
  amcAvailable: boolean;
  amcCharges: string;
  hostingResponsibility: string;
  domainResponsibility: string;
  // Section K
  cancellationConditions: string;
  forceMajeure: string;
  disputeResolution: string;
  applicableLaw: string;
  jurisdiction: string;
  noticePeriod: string;
  // Section L
  signingDate: string;
  signingPlace: string;
  witnessDetails: string;
}

export interface EmployeeAgreementData {
  // Section A
  employeeId: string;
  employeeFullName: string;
  employeeCode: string;
  email: string;
  phone: string;
  address: string;
  department: string;
  // Section B
  agreementDate: string;
  joiningDate: string;
  designation: string;
  reportingManager: string;
  employmentType: "Full-Time" | "Part-Time" | "Contract" | "Internship";
  workLocation: string;
  workArrangement: "On-site" | "Remote" | "Hybrid";
  // Section C
  responsibilities: ResponsibilityItem[];
  // Section D
  salaryType: string;
  monthlySalary: number;
  annualCtc: number;
  salaryPaymentDate: string;
  applicableDeductions: string;
  incentives: string;
  bonus: string;
  additionalBenefits: string;
  // Section E
  workingDays: string;
  startTime: string;
  endTime: string;
  breakDuration: string;
  weeklyHolidays: string;
  attendancePolicy: string;
  remoteWorkPolicy: string;
  // Section F
  probationApplicable: boolean;
  probationDuration: string;
  probationStartDate: string;
  evaluationConditions: string;
  // Section G
  casualLeave: number;
  sickLeave: number;
  earnedLeave: number;
  leaveApprovalProcess: string;
  // Section H & I
  confidentialityClause: string;
  ipAssignmentClause: string;
  // Section J
  companyAssets: string;
  assetReturnProcess: string;
  // Section K
  performanceExpectations: string;
  conductPolicy: string;
  // Section L
  noticePeriod: string;
  resignationProcedure: string;
  finalSettlement: string;
  // Section M
  applicableLaw: string;
  disputeResolution: string;
  signingDate: string;
  signingPlace: string;
  witnessDetails: string;
}

export interface ContractVersionRecord {
  versionNumber: number;
  createdAt: string;
  createdBy: string;
  changeDescription: string;
  contentHash: string;
  status: ContractStatus;
  clientData?: ClientAgreementData;
  employeeData?: EmployeeAgreementData;
}

export interface ManagedContract {
  id: string;
  agreementNumber: string;
  category: ContractCategory;
  title: string;
  status: ContractStatus;
  createdAt: string;
  updatedAt: string;
  expiryDate?: string;
  templateName?: string;
  clientData?: ClientAgreementData;
  employeeData?: EmployeeAgreementData;
  versions: ContractVersionRecord[];
}

export interface ContractTemplate {
  id: string;
  name: string;
  category: ContractCategory;
  description: string;
  archived: boolean;
  defaultScope?: string[];
  defaultResponsibilities?: string[];
  legalSummary: string;
}

const CONTRACTS_KEY = "nexora_contracts_v1";
const TEMPLATES_KEY = "nexora_contract_templates_v1";

export const DEFAULT_TEMPLATES: ContractTemplate[] = [
  {
    id: "tpl-c-1",
    name: "Website Development Agreement",
    category: "CLIENT",
    description: "Standard responsive corporate website design and deployment agreement.",
    archived: false,
    defaultScope: ["UI/UX Design", "Frontend Development", "CMS & SEO Setup"],
    legalSummary: "Includes 2 revision rounds, 30-day warranty, and milestone-based payment.",
  },
  {
    id: "tpl-c-2",
    name: "E-commerce Development Agreement",
    category: "CLIENT",
    description: "Online store with catalog, cart, checkout, and payment gateway integration.",
    archived: false,
    defaultScope: ["Product Management", "Order Management", "Payment Integration"],
    legalSummary: "Covers payment gateway integration, order workflow, and security testing.",
  },
  {
    id: "tpl-c-3",
    name: "Software Development Agreement",
    category: "CLIENT",
    description: "Custom enterprise software engineering and API integration contract.",
    archived: false,
    defaultScope: ["Admin Dashboard", "API Integration", "Reports and Analytics"],
    legalSummary: "Distinguishes company reusable libraries from client-specific IP deliverables.",
  },
  {
    id: "tpl-c-4",
    name: "Mobile App Development Agreement",
    category: "CLIENT",
    description: "iOS & Android cross-platform mobile application delivery contract.",
    archived: false,
    defaultScope: ["User Authentication", "Push Notifications", "App Store Submission"],
    legalSummary: "Includes store deployment support and post-launch bug-fix warranty.",
  },
  {
    id: "tpl-c-5",
    name: "SaaS Development Agreement",
    category: "CLIENT",
    description: "Multi-tenant SaaS platform architecture, billing, and portal delivery.",
    archived: false,
    defaultScope: ["Tenant Isolation", "Customer Dashboard", "Subscription Billing"],
    legalSummary: "Covers multi-tenant isolation, RBAC, and cloud deployment handover.",
  },
  {
    id: "tpl-c-6",
    name: "General IT Services Agreement",
    category: "CLIENT",
    description: "Ongoing consulting, maintenance, and technical support services.",
    archived: false,
    defaultScope: ["System Monitoring", "Monthly Maintenance", "Security Updates"],
    legalSummary: "Monthly retainer or AMC terms with SLA response windows.",
  },
  {
    id: "tpl-e-1",
    name: "Full-Time Employment Agreement",
    category: "EMPLOYEE",
    description: "Standard permanent full-time employment contract with probation & benefits.",
    archived: false,
    defaultResponsibilities: ["Core Engineering Delivery", "Code Reviews & Quality", "Client Collaboration"],
    legalSummary: "Includes 3-month probation, standard leave policy, IP assignment, and confidentiality.",
  },
  {
    id: "tpl-e-2",
    name: "Part-Time Employment Agreement",
    category: "EMPLOYEE",
    description: "Flexible part-time employment schedule and pro-rata compensation.",
    archived: false,
    defaultResponsibilities: ["Scheduled Sprint Tasks", "Documentation"],
    legalSummary: "Defines weekly hours, pro-rata pay, and confidentiality obligations.",
  },
  {
    id: "tpl-e-3",
    name: "Contract Employee Agreement",
    category: "EMPLOYEE",
    description: "Fixed-term project contractor engagement agreement.",
    archived: false,
    defaultResponsibilities: ["Milestone Deliverable Execution", "Handover Documentation"],
    legalSummary: "Fixed-term engagement with deliverable handover and IP assignment.",
  },
  {
    id: "tpl-e-4",
    name: "Internship Agreement",
    category: "EMPLOYEE",
    description: "Structured internship program with mentorship and stipend terms.",
    archived: false,
    defaultResponsibilities: ["Assisted Feature Development", "Learning & QA Support"],
    legalSummary: "Defines internship duration, stipend, mentorship, and confidentiality.",
  },
];

export async function computeSha256Hex(payload: unknown): Promise<string> {
  const text = JSON.stringify(payload);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16).padStart(64, "0");
}

export function createDefaultClientData(): ClientAgreementData {
  const today = new Date().toISOString().slice(0, 10);
  return {
    agreementDate: today,
    companyLegalName: "Gen Z Neural-X Technologies Pvt. Ltd.",
    companyBrandName: "Nexora by Gen Z Neural-X",
    companyAddress: "Chennai, Tamil Nadu, India",
    companyRepresentative: "Master Admin",
    clientLegalName: "Acme Corp",
    clientContactPerson: "Sarah Johnson",
    clientEmail: "sarah@acme.com",
    clientPhone: "+91 98765 43210",
    clientAddress: "Bengaluru, Karnataka, India",
    tenantId: "tenant-acme",
    projectId: "proj-1",
    projectName: "Enterprise Brand Redesign",
    projectCategory: "Web Application",
    projectDescription: "End-to-end client portal and web platform implementation.",
    businessRequirements: "Multi-tenant portal with role-based access and real-time updates.",
    expectedDeliverables: "Production web application, documentation, and deployment handover.",
    scopeItems: [
      {
        id: "sc-1",
        moduleName: "User Authentication",
        description: "Secure client and employee login with password recovery.",
        deliverables: "Login, Forgot Password, Session Handling",
        included: true,
        estimatedCompletion: "Week 1",
      },
      {
        id: "sc-2",
        moduleName: "Admin Dashboard",
        description: "Operations management for clients, employees, and contracts.",
        deliverables: "Admin Portal UI & Workflows",
        included: true,
        estimatedCompletion: "Week 3",
      },
    ],
    outOfScope: "Third-party paid SaaS subscriptions, custom hardware procurement, and paid ad spend.",
    techFrontend: "React.js, TypeScript, Tailwind CSS",
    techBackend: "REST / Serverless APIs",
    techDatabase: "TiDB Cloud (MySQL-compatible)",
    techHosting: "Vercel",
    techApis: "Resend, Ably",
    techTools: "GitHub, Vitest",
    startDate: today,
    uiuxDate: today,
    devDate: today,
    testingPeriod: "7 business days",
    finalDeliveryDate: today,
    estimatedDuration: "6 Weeks",
    totalCost: 100000,
    currency: "INR",
    taxPercent: 18,
    discount: 0,
    finalPayable: 118000,
    paymentMethod: "Bank Transfer / NEFT / UPI",
    paymentTerms: "Milestone-based invoicing within 7 days of milestone completion.",
    milestones: [
      {
        id: "ms-1",
        name: "Project Kickoff Advance",
        description: "Initial architecture & UI/UX kickoff",
        percentage: 40,
        amount: 47200,
        dueDate: today,
        status: "PENDING",
      },
      {
        id: "ms-2",
        name: "50% Mid-Project Review",
        description: "Core modules delivered for Admin & Client review",
        percentage: 30,
        amount: 35400,
        dueDate: today,
        status: "PENDING",
      },
      {
        id: "ms-3",
        name: "Final Delivery & Handover",
        description: "Production deployment and source handover",
        percentage: 30,
        amount: 35400,
        dueDate: today,
        status: "PENDING",
      },
    ],
    includedRevisions: 2,
    additionalRevisionCharge: "INR 5,000 per revision round",
    changeRequestProcess: "Written change request approved by both Client and Gen Z Neural-X.",
    additionalFeatureCharges: "Estimated separately based on effort.",
    timelineExtensionConditions: "Scope additions or delayed client feedback extend delivery dates.",
    testingResponsibilities: "Gen Z Neural-X performs QA; Client performs UAT.",
    bugFixingProcess: "Reported defects prioritized by severity during UAT.",
    clientReviewPeriod: "5 business days",
    acceptanceConditions: "Written sign-off or absence of critical defects after review period.",
    sourceCodeOwnership:
      "Client owns custom project deliverables upon full payment; Gen Z Neural-X retains ownership of pre-existing reusable tools and libraries.",
    designOwnership: "Custom UI designs transfer to Client upon full settlement.",
    thirdPartyLicenses: "Subject to respective third-party vendor license terms.",
    ipTransferConditions: "IP transfers strictly upon receipt of 100% of Final Payable Amount.",
    confidentialityClause: "Both parties agree to protect confidential business and technical data.",
    dataProtectionClause: "Client data is processed solely for delivering agreed services.",
    freeSupportPeriod: "30 days post-launch",
    warrantyPeriod: "30 days bug-fix warranty",
    amcAvailable: true,
    amcCharges: "Optional INR 15,000/month",
    hostingResponsibility: "Client-owned Vercel/Cloud account",
    domainResponsibility: "Client-owned domain registrar",
    cancellationConditions: "Either party may terminate with 15 days written notice.",
    forceMajeure: "Neither party is liable for delays caused by events beyond reasonable control.",
    disputeResolution: "Amicable negotiation followed by arbitration under Indian law.",
    applicableLaw: "Laws of India",
    jurisdiction: "Chennai, Tamil Nadu",
    noticePeriod: "15 days",
    signingDate: today,
    signingPlace: "Chennai",
    witnessDetails: "Optional",
  };
}

export function createDefaultEmployeeData(): EmployeeAgreementData {
  const today = new Date().toISOString().slice(0, 10);
  return {
    employeeId: "emp-1",
    employeeFullName: "Arjun Kumar",
    employeeCode: "GNX-EMP-001",
    email: "arjun@genzneuralx.com",
    phone: "+91 98765 00001",
    address: "Chennai, Tamil Nadu, India",
    department: "Engineering",
    agreementDate: today,
    joiningDate: today,
    designation: "Full-Stack Developer",
    reportingManager: "Master Admin",
    employmentType: "Full-Time",
    workLocation: "Chennai",
    workArrangement: "Hybrid",
    responsibilities: [
      {
        id: "resp-1",
        title: "Frontend & Backend Development",
        description: "Develop assigned client portal modules and maintain code quality.",
        department: "Engineering",
        deliverables: "Tested features and clean pull requests",
      },
    ],
    salaryType: "Monthly Fixed",
    monthlySalary: 45000,
    annualCtc: 540000,
    salaryPaymentDate: "5th of every month",
    applicableDeductions: "Subject to applicable statutory rules and company policy.",
    incentives: "Performance-linked quarterly bonus",
    bonus: "Annual performance bonus (discretionary)",
    additionalBenefits: "Health coverage & learning allowance",
    workingDays: "Monday to Friday",
    startTime: "09:30 AM",
    endTime: "06:30 PM",
    breakDuration: "1 Hour",
    weeklyHolidays: "Saturday & Sunday",
    attendancePolicy: "Daily check-in on workspace portal",
    remoteWorkPolicy: "Hybrid with manager approval",
    probationApplicable: true,
    probationDuration: "3 Months",
    probationStartDate: today,
    evaluationConditions: "Performance and code quality review at end of probation.",
    casualLeave: 12,
    sickLeave: 6,
    earnedLeave: 12,
    leaveApprovalProcess: "Apply at least 2 days in advance (except sick leave).",
    confidentialityClause:
      "Employee must protect all client data, source code, credentials, and internal documents.",
    ipAssignmentClause:
      "Work products created during employment are assigned to Gen Z Neural-X subject to applicable law.",
    companyAssets: "Company Laptop, Official Email, GitHub & Portal Access",
    assetReturnProcess: "All company hardware and credentials must be returned upon exit.",
    performanceExpectations: "Maintain clean code, meet sprint commitments, and communicate clearly.",
    conductPolicy: "Adhere to professional workplace conduct and zero conflict of interest.",
    noticePeriod: "30 Days",
    resignationProcedure: "Submit written resignation to Reporting Manager / Admin.",
    finalSettlement: "Full & final settlement processed after asset return and handover.",
    applicableLaw: "Laws of India",
    disputeResolution: "Internal review followed by mediation/arbitration.",
    signingDate: today,
    signingPlace: "Chennai",
    witnessDetails: "Optional",
  };
}

const INITIAL_CONTRACTS: ManagedContract[] = [
  {
    id: "ctr-init-1",
    agreementNumber: "GNX-CLI-2026-001",
    category: "CLIENT",
    title: "Website & Portal Development Agreement — Acme Corp",
    status: "AWAITING_SIGNATURE",
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-21T09:00:00.000Z",
    expiryDate: "2027-12-20",
    templateName: "Website Development Agreement",
    clientData: createDefaultClientData(),
    versions: [
      {
        versionNumber: 1,
        createdAt: "2026-12-20T10:00:00.000Z",
        createdBy: "admin@genzneuralx.com",
        changeDescription: "Initial issued agreement draft",
        contentHash: "a1b2c3d4e5f678901234567890abcdef1234567890abcdef1234567890abcdef",
        status: "AWAITING_SIGNATURE",
        clientData: createDefaultClientData(),
      },
    ],
  },
  {
    id: "ctr-init-2",
    agreementNumber: "GNX-EMP-2026-001",
    category: "EMPLOYEE",
    title: "Full-Time Employment Agreement — Arjun Kumar",
    status: "ACTIVE",
    createdAt: "2026-12-18T08:00:00.000Z",
    updatedAt: "2026-12-19T11:00:00.000Z",
    templateName: "Full-Time Employment Agreement",
    employeeData: createDefaultEmployeeData(),
    versions: [
      {
        versionNumber: 1,
        createdAt: "2026-12-18T08:00:00.000Z",
        createdBy: "admin@genzneuralx.com",
        changeDescription: "Signed employment agreement activated",
        contentHash: "f0e1d2c3b4a5968778695a4b3c2d1e0ff0e1d2c3b4a5968778695a4b3c2d1e0f",
        status: "ACTIVE",
        employeeData: createDefaultEmployeeData(),
      },
    ],
  },
];

export function loadContracts(): ManagedContract[] {
  try {
    const raw = localStorage.getItem(CONTRACTS_KEY);
    if (!raw) {
      localStorage.setItem(CONTRACTS_KEY, JSON.stringify(INITIAL_CONTRACTS));
      return INITIAL_CONTRACTS;
    }
    return JSON.parse(raw) as ManagedContract[];
  } catch {
    return INITIAL_CONTRACTS;
  }
}

export function saveContracts(contracts: ManagedContract[]): void {
  localStorage.setItem(CONTRACTS_KEY, JSON.stringify(contracts));
}

export function loadTemplates(): ContractTemplate[] {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY);
    if (!raw) {
      localStorage.setItem(TEMPLATES_KEY, JSON.stringify(DEFAULT_TEMPLATES));
      return DEFAULT_TEMPLATES;
    }
    return JSON.parse(raw) as ContractTemplate[];
  } catch {
    return DEFAULT_TEMPLATES;
  }
}

export function saveTemplates(templates: ContractTemplate[]): void {
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
}

export function generateAgreementNumber(category: ContractCategory, existingCount: number): string {
  const year = new Date().getFullYear();
  const prefix = category === "CLIENT" ? "GNX-CLI" : "GNX-EMP";
  const seq = String(existingCount + 1).padStart(3, "0");
  return `${prefix}-${year}-${seq}`;
}

export interface UploadedContractPdf {
  id: string;
  title: string;
  category: ContractCategory;
  partyName: string;
  fileName: string;
  fileSizeBytes: number;
  pdfDataUrl: string;
  uploadedAt: string;
}

const UPLOADED_CONTRACTS_KEY = "nexora_uploaded_contract_pdfs_v1";

export function loadUploadedContractPdfs(): UploadedContractPdf[] {
  try {
    const raw = localStorage.getItem(UPLOADED_CONTRACTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as UploadedContractPdf[];
  } catch {
    return [];
  }
}

export function saveUploadedContractPdfs(items: UploadedContractPdf[]): void {
  localStorage.setItem(UPLOADED_CONTRACTS_KEY, JSON.stringify(items));
}

export const ALLOWED_TRANSITIONS: Record<ContractStatus, ContractStatus[]> = {
  DRAFT: ["INTERNAL_REVIEW", "PENDING_CLIENT_REVIEW", "PENDING_EMPLOYEE_REVIEW", "CANCELLED", "ARCHIVED"],
  INTERNAL_REVIEW: ["DRAFT", "PENDING_CLIENT_REVIEW", "PENDING_EMPLOYEE_REVIEW", "AWAITING_SIGNATURE", "REJECTED"],
  PENDING_CLIENT_REVIEW: ["AWAITING_SIGNATURE", "REJECTED", "DRAFT"],
  PENDING_EMPLOYEE_REVIEW: ["AWAITING_SIGNATURE", "REJECTED", "DRAFT"],
  AWAITING_SIGNATURE: ["ACTIVE", "REJECTED", "CANCELLED"],
  ACTIVE: ["EXPIRED", "TERMINATED", "ARCHIVED"],
  REJECTED: ["DRAFT", "ARCHIVED"],
  EXPIRED: ["ARCHIVED"],
  TERMINATED: ["ARCHIVED"],
  CANCELLED: ["ARCHIVED"],
  ARCHIVED: [],
};
