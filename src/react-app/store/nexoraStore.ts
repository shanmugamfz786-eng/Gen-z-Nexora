export interface ClientWorkspace {
  id: string;
  companyName: string;
  slug: string;
  contactPerson: string;
  email: string;
  phone: string;
  password: string;
  logoDataUrl?: string;
  address?: string;
  gstNumber?: string;
  website?: string;
  privacyPolicy?: string;
  refundPolicy?: string;
  termsConditions?: string;
  businessCategory?: string;
  brandColors?: string;
  referenceSites?: string;
  productCategories?: string;
  productCount?: string;
  paymentGateway?: string;
  codEnabled?: boolean;
  shippingDetails?: string;
  socialLinks?: string;
  notes?: string;
  domainRegistrar?: string;
  domainStatus?: string;
  hostingProvider?: string;
  paymentMerchantId?: string;
  accessNotes?: string;
  status: "ACTIVE" | "PENDING_INVITATION";
  createdAt: string;
}

export interface EmployeeAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  tenantId: string;
  tenantSlug: string;
  companyName: string;
  status: "ACTIVE";
  createdAt: string;
}

export interface ProjectMessage {
  id: string;
  senderName: string;
  senderRole: "CLIENT" | "EMPLOYEE" | "ADMIN";
  text: string;
  createdAt: string;
}

export interface SharedDocumentItem {
  id: string;
  title: string;
  fileName: string;
  fileSizeBytes: number;
  dataUrl: string;
  uploadedByRole: "CLIENT" | "EMPLOYEE";
  uploadedAt: string;
}

export interface MeetingItem {
  id: string;
  title: string;
  date: string;
  time: string;
  meetLink: string;
  agenda: string;
  status: "SCHEDULED" | "COMPLETED";
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  read: boolean;
  createdAt: string;
}

export interface ProjectFeedback {
  rating: number;
  comment: string;
  submittedAt: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  tenantId: string;
  tenantSlug: string;
  companyName: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  progress: number;
  startApproved: boolean;
  midApproved: boolean;
  messages: ProjectMessage[];
  feedback?: ProjectFeedback;
  createdAt: string;
}

export interface ContractItem {
  id: string;
  title: string;
  tenantId: string;
  tenantSlug: string;
  companyName: string;
  amount: string;
  terms: string;
  status: "DRAFT" | "SENT" | "SIGNED";
  createdAt: string;
}

export interface DeliverableItem {
  id: string;
  projectName: string;
  title: string;
  previewUrl: string;
  notes: string;
  status: "PENDING_REVIEW" | "APPROVED" | "CHANGES_REQUESTED";
  clientComment?: string;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  title: string;
  amount: string;
  dueDate: string;
  status: "PAID" | "PENDING" | "OVERDUE";
  paidAt?: string;
}

export interface LaunchChecklistItem {
  id: string;
  label: string;
  category: string;
  completed: boolean;
  verifiedBy?: string;
}

export interface ChangeRequestItem {
  id: string;
  title: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
}

export interface EmployeeTaskItem {
  id: string;
  projectName: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate: string;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  employeeName: string;
  updatedAt: string;
}

export interface WorkLogItem {
  id: string;
  employeeEmail: string;
  employeeName: string;
  date: string;
  clockIn: string;
  clockOut: string;
  hoursWorked: string;
  summary: string;
  blockers: string;
  status: "CLOCKED_IN" | "SUBMITTED";
}

export interface LeaveRequestItem {
  id: string;
  employeeEmail: string;
  employeeName: string;
  leaveType: "Casual Leave" | "Sick Leave" | "Earned Leave";
  fromDate: string;
  toDate: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminNote?: string;
}

export interface ActivityItem {
  id: string;
  action: string;
  detail: string;
  createdAt: string;
}

interface NexoraState {
  clients: ClientWorkspace[];
  employees: EmployeeAccount[];
  projects: ProjectItem[];
  contracts: ContractItem[];
  deliverables: DeliverableItem[];
  invoices: InvoiceItem[];
  changeRequests: ChangeRequestItem[];
  sharedDocuments: SharedDocumentItem[];
  meetings: MeetingItem[];
  notifications: NotificationItem[];
  tasks: EmployeeTaskItem[];
  workLogs: WorkLogItem[];
  leaveRequests: LeaveRequestItem[];
  launchChecklist: LaunchChecklistItem[];
  activity: ActivityItem[];
}

const STORAGE_KEY = "nexora_react_state_v3";

const DEFAULT_STATE: NexoraState = {
  clients: [
    {
      id: "tenant-acme",
      companyName: "Acme Corp",
      slug: "acme",
      contactPerson: "Sarah Johnson",
      email: "sarah@acme.com",
      phone: "+91 98765 43210",
      password: "Client@123",
      status: "ACTIVE",
      createdAt: "2026-12-20T10:00:00.000Z",
    },
  ],
  employees: [
    {
      id: "emp-1",
      name: "Arjun Kumar",
      email: "arjun@genzneuralx.com",
      password: "Employee@123",
      tenantId: "tenant-acme",
      tenantSlug: "acme",
      companyName: "Acme Corp",
      status: "ACTIVE",
      createdAt: "2026-12-20T10:15:00.000Z",
    },
  ],
  projects: [
    {
      id: "proj-1",
      name: "Enterprise Brand Redesign",
      tenantId: "tenant-acme",
      tenantSlug: "acme",
      companyName: "Acme Corp",
      employeeId: "emp-1",
      employeeName: "Arjun Kumar",
      employeeEmail: "arjun@genzneuralx.com",
      progress: 50,
      startApproved: true,
      midApproved: false,
      createdAt: "2026-12-20T10:30:00.000Z",
      messages: [
        {
          id: "msg-1",
          senderName: "Sarah Johnson",
          senderRole: "CLIENT",
          text: "Hi Arjun, excited to start the Enterprise Brand Redesign!",
          createdAt: "2026-12-20T10:35:00.000Z",
        },
        {
          id: "msg-2",
          senderName: "Arjun Kumar",
          senderRole: "EMPLOYEE",
          text: "Hi Sarah! First 50% wireframes and visual concepts are complete. Waiting for Admin permission to proceed past 50%.",
          createdAt: "2026-12-20T11:00:00.000Z",
        },
      ],
    },
  ],
  contracts: [
    {
      id: "ctr-1",
      title: "Master Services Agreement — Enterprise Redesign",
      tenantId: "tenant-acme",
      tenantSlug: "acme",
      companyName: "Acme Corp",
      amount: "$12,000",
      terms: "50% upfront upon start approval, 50% upon final delivery.",
      status: "SENT",
      createdAt: "2026-12-20T10:20:00.000Z",
    },
  ],
  deliverables: [
    {
      id: "del-1",
      projectName: "Enterprise Brand Redesign",
      title: "Homepage & Storefront UI Mockup",
      previewUrl: "https://figma.com",
      notes: "Initial layout and responsive mobile screens ready for client review.",
      status: "PENDING_REVIEW",
      createdAt: "2026-12-21T12:00:00.000Z",
    },
  ],
  invoices: [
    {
      id: "inv-1",
      invoiceNumber: "INV-2026-001",
      title: "Project Kickoff Advance (40%)",
      amount: "INR 47,200",
      dueDate: "2026-12-20",
      status: "PAID",
      paidAt: "2026-12-20",
    },
    {
      id: "inv-2",
      invoiceNumber: "INV-2026-002",
      title: "50% Mid-Project Milestone (30%)",
      amount: "INR 35,400",
      dueDate: "2026-12-30",
      status: "PENDING",
    },
  ],
  changeRequests: [
    {
      id: "cr-1",
      title: "Add WhatsApp Order Notification Button",
      priority: "MEDIUM",
      description: "Send quick WhatsApp confirmation link after checkout.",
      status: "IN_PROGRESS",
      createdAt: "2026-12-22T09:30:00.000Z",
    },
  ],
  sharedDocuments: [],
  tasks: [
    {
      id: "tsk-1",
      projectName: "Enterprise Brand Redesign",
      title: "Responsive Header, Navigation & Hero Section",
      description: "Implement desktop/mobile navigation, brand logo placement, and responsive layout.",
      priority: "HIGH",
      dueDate: "2026-12-24",
      status: "DONE",
      employeeName: "Arjun Kumar",
      updatedAt: "2026-12-21T16:00:00.000Z",
    },
    {
      id: "tsk-2",
      projectName: "Enterprise Brand Redesign",
      title: "Product Catalog & Checkout Flow UI",
      description: "Build category filters, cart drawer, and Razorpay/COD checkout summary.",
      priority: "HIGH",
      dueDate: "2026-12-27",
      status: "IN_PROGRESS",
      employeeName: "Arjun Kumar",
      updatedAt: "2026-12-22T11:30:00.000Z",
    },
  ],
  workLogs: [
    {
      id: "wl-1",
      employeeEmail: "arjun@genzneuralx.com",
      employeeName: "Arjun Kumar",
      date: "2026-12-22",
      clockIn: "09:30 AM",
      clockOut: "06:30 PM",
      hoursWorked: "8h 00m",
      summary:
        "Completed homepage storefront mockup, responsive mobile drawer, and submitted deliverable for client review.",
      blockers: "Waiting for Admin >50% continuation approval.",
      status: "SUBMITTED",
    },
  ],
  leaveRequests: [],
  launchChecklist: [
    { id: "lc-1", label: "Mobile & Tablet Responsive Verified", category: "UI/UX", completed: true, verifiedBy: "Arjun Kumar" },
    { id: "lc-2", label: "SSL Certificate & HTTPS Active", category: "Security", completed: true, verifiedBy: "Arjun Kumar" },
    { id: "lc-3", label: "Payment Gateway Live / Test Verified", category: "Payments", completed: false },
    { id: "lc-4", label: "SEO Meta Tags & Favicon Configured", category: "SEO", completed: false },
    { id: "lc-5", label: "Privacy, Refund & Terms Policies Linked", category: "Legal", completed: false },
    { id: "lc-6", label: "Domain DNS & Production Deployment Ready", category: "Hosting", completed: false },
  ],
  meetings: [
    {
      id: "mtg-1",
      title: "Weekly Progress & UI Review",
      date: "2026-12-26",
      time: "11:00 AM",
      meetLink: "https://meet.google.com",
      agenda: "Walkthrough of completed 50% storefront screens and next sprint.",
      status: "SCHEDULED",
    },
  ],
  notifications: [
    {
      id: "ntf-1",
      title: "Deliverable Ready for Review",
      detail: "Homepage & Storefront UI Mockup was submitted by Arjun Kumar.",
      read: false,
      createdAt: "2026-12-21T12:00:00.000Z",
    },
    {
      id: "ntf-2",
      title: "Project Paused at 50% Gate",
      detail: "Enterprise Brand Redesign reached 50% and awaits Admin continuation approval.",
      read: false,
      createdAt: "2026-12-21T14:00:00.000Z",
    },
  ],
  activity: [
    {
      id: "act-1",
      action: "CLIENT_CREATED",
      detail: "Acme Corp (acme) workspace initialized",
      createdAt: "2026-12-20T10:00:00.000Z",
    },
    {
      id: "act-2",
      action: "EMPLOYEE_CREATED",
      detail: "Arjun Kumar assigned to Acme Corp",
      createdAt: "2026-12-20T10:15:00.000Z",
    },
  ],
};

export function loadNexoraState(): NexoraState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STATE));
      return DEFAULT_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<NexoraState>;
    return {
      clients: parsed.clients ?? DEFAULT_STATE.clients,
      employees: parsed.employees ?? DEFAULT_STATE.employees,
      projects: parsed.projects ?? DEFAULT_STATE.projects,
      contracts: parsed.contracts ?? DEFAULT_STATE.contracts,
      deliverables: parsed.deliverables ?? DEFAULT_STATE.deliverables,
      invoices: parsed.invoices ?? DEFAULT_STATE.invoices,
      changeRequests: parsed.changeRequests ?? DEFAULT_STATE.changeRequests,
      sharedDocuments: parsed.sharedDocuments ?? DEFAULT_STATE.sharedDocuments,
      meetings: parsed.meetings ?? DEFAULT_STATE.meetings,
      notifications: parsed.notifications ?? DEFAULT_STATE.notifications,
      tasks: parsed.tasks ?? DEFAULT_STATE.tasks,
      workLogs: parsed.workLogs ?? DEFAULT_STATE.workLogs,
      leaveRequests: parsed.leaveRequests ?? DEFAULT_STATE.leaveRequests,
      launchChecklist: parsed.launchChecklist ?? DEFAULT_STATE.launchChecklist,
      activity: parsed.activity ?? DEFAULT_STATE.activity,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveNexoraState(state: NexoraState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function addClientWorkspace(input: {
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  password: string;
}): ClientWorkspace {
  const state = loadNexoraState();
  const baseSlug = input.companyName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "client";
  const slug = state.clients.some((c) => c.slug === baseSlug)
    ? `${baseSlug}-${Date.now().toString().slice(-4)}`
    : baseSlug;

  const client: ClientWorkspace = {
    id: `tenant-${Date.now()}`,
    companyName: input.companyName.trim(),
    slug,
    contactPerson: input.contactPerson.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    password: input.password,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };

  state.clients.unshift(client);
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "CLIENT_CREATED",
    detail: `${client.companyName} (${client.email}) created`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return client;
}

export function addEmployeeAccount(input: {
  name: string;
  email: string;
  password: string;
  tenantId: string;
}): EmployeeAccount {
  const state = loadNexoraState();
  const tenant = state.clients.find((c) => c.id === input.tenantId) ?? state.clients[0];

  const employee: EmployeeAccount = {
    id: `emp-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
    tenantId: tenant?.id ?? "tenant-acme",
    tenantSlug: tenant?.slug ?? "acme",
    companyName: tenant?.companyName ?? "Acme Corp",
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };

  state.employees.unshift(employee);
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "EMPLOYEE_CREATED",
    detail: `${employee.name} (${employee.email}) assigned to ${employee.companyName}`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return employee;
}

export function updateEmployeeAccount(
  employeeId: string,
  input: { name: string; email: string; password?: string },
): EmployeeAccount | null {
  const state = loadNexoraState();
  const employee = state.employees.find((e) => e.id === employeeId);
  if (!employee) return null;

  employee.name = input.name.trim();
  employee.email = input.email.trim().toLowerCase();
  if (input.password && input.password.length >= 6) {
    employee.password = input.password;
  }

  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "EMPLOYEE_UPDATED",
    detail: `${employee.name} (${employee.email}) updated${input.password ? " (password changed)" : ""}`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return employee;
}

export function updateClientProfile(
  email: string,
  updates: {
    companyName: string;
    contactPerson: string;
    phone: string;
    logoDataUrl: string;
    address: string;
    gstNumber: string;
    website: string;
    privacyPolicy: string;
    refundPolicy: string;
    termsConditions: string;
    businessCategory: string;
    brandColors: string;
    referenceSites: string;
    productCategories: string;
    productCount: string;
    paymentGateway: string;
    codEnabled: boolean;
    shippingDetails: string;
    socialLinks: string;
    notes: string;
  },
): ClientWorkspace | null {
  const state = loadNexoraState();
  const normalized = email.trim().toLowerCase();
  const client = state.clients.find((c) => c.email.toLowerCase() === normalized);
  if (!client) return null;

  client.companyName = updates.companyName.trim();
  client.contactPerson = updates.contactPerson.trim();
  client.phone = updates.phone.trim();
  client.logoDataUrl = updates.logoDataUrl;
  client.address = updates.address.trim();
  client.gstNumber = updates.gstNumber.trim();
  client.website = updates.website.trim();
  client.privacyPolicy = updates.privacyPolicy.trim();
  client.refundPolicy = updates.refundPolicy.trim();
  client.termsConditions = updates.termsConditions.trim();
  client.businessCategory = updates.businessCategory.trim();
  client.brandColors = updates.brandColors.trim();
  client.referenceSites = updates.referenceSites.trim();
  client.productCategories = updates.productCategories.trim();
  client.productCount = updates.productCount.trim();
  client.paymentGateway = updates.paymentGateway.trim();
  client.codEnabled = updates.codEnabled;
  client.shippingDetails = updates.shippingDetails.trim();
  client.socialLinks = updates.socialLinks.trim();
  client.notes = updates.notes.trim();

  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "CLIENT_PROFILE_UPDATED",
    detail: `${client.companyName} updated their company & e-commerce details`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return client;
}

export function addDeliverable(input: {
  projectName: string;
  title: string;
  previewUrl: string;
  notes: string;
}): DeliverableItem {
  const state = loadNexoraState();
  const item: DeliverableItem = {
    id: `del-${Date.now()}`,
    projectName: input.projectName,
    title: input.title.trim(),
    previewUrl: input.previewUrl.trim(),
    notes: input.notes.trim(),
    status: "PENDING_REVIEW",
    createdAt: new Date().toISOString(),
  };
  state.deliverables.unshift(item);
  saveNexoraState(state);
  return item;
}

export function decideDeliverable(
  id: string,
  status: "APPROVED" | "CHANGES_REQUESTED",
  clientComment?: string,
): void {
  const state = loadNexoraState();
  const item = state.deliverables.find((d) => d.id === id);
  if (!item) return;
  item.status = status;
  if (clientComment?.trim()) {
    item.clientComment = clientComment.trim();
  }
  saveNexoraState(state);
}

export function addChangeRequest(input: {
  title: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  description: string;
}): ChangeRequestItem {
  const state = loadNexoraState();
  const item: ChangeRequestItem = {
    id: `cr-${Date.now()}`,
    title: input.title.trim(),
    priority: input.priority,
    description: input.description.trim(),
    status: "OPEN",
    createdAt: new Date().toISOString(),
  };
  state.changeRequests.unshift(item);
  saveNexoraState(state);
  return item;
}

export function updateChangeRequestStatus(
  id: string,
  status: ChangeRequestItem["status"],
): void {
  const state = loadNexoraState();
  const item = state.changeRequests.find((c) => c.id === id);
  if (!item) return;
  item.status = status;
  saveNexoraState(state);
}

export function addSharedDocument(input: {
  title: string;
  fileName: string;
  fileSizeBytes: number;
  dataUrl: string;
  uploadedByRole: "CLIENT" | "EMPLOYEE";
}): SharedDocumentItem {
  const state = loadNexoraState();
  const item: SharedDocumentItem = {
    id: `doc-${Date.now()}`,
    title: input.title.trim(),
    fileName: input.fileName,
    fileSizeBytes: input.fileSizeBytes,
    dataUrl: input.dataUrl,
    uploadedByRole: input.uploadedByRole,
    uploadedAt: new Date().toISOString(),
  };
  state.sharedDocuments.unshift(item);
  state.notifications.unshift({
    id: `ntf-${Date.now()}`,
    title: "New Document Uploaded",
    detail: `${input.uploadedByRole} uploaded "${item.title}" (${item.fileName}).`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return item;
}

export function addMeeting(input: {
  title: string;
  date: string;
  time: string;
  meetLink: string;
  agenda: string;
}): MeetingItem {
  const state = loadNexoraState();
  const item: MeetingItem = {
    id: `mtg-${Date.now()}`,
    title: input.title.trim(),
    date: input.date,
    time: input.time,
    meetLink: input.meetLink.trim(),
    agenda: input.agenda.trim(),
    status: "SCHEDULED",
  };
  state.meetings.unshift(item);
  state.notifications.unshift({
    id: `ntf-${Date.now()}`,
    title: "Meeting Scheduled",
    detail: `${item.title} on ${item.date} at ${item.time}.`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return item;
}

export function markMeetingCompleted(id: string): void {
  const state = loadNexoraState();
  const item = state.meetings.find((m) => m.id === id);
  if (!item) return;
  item.status = "COMPLETED";
  saveNexoraState(state);
}

export function markAllNotificationsRead(): void {
  const state = loadNexoraState();
  state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
  saveNexoraState(state);
}

export function submitProjectFeedback(
  projectId: string,
  rating: number,
  comment: string,
): void {
  const state = loadNexoraState();
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return;
  project.feedback = {
    rating,
    comment: comment.trim(),
    submittedAt: new Date().toISOString(),
  };
  saveNexoraState(state);
}

export function updateClientAccessDetails(
  email: string,
  updates: {
    domainRegistrar: string;
    domainStatus: string;
    hostingProvider: string;
    paymentMerchantId: string;
    accessNotes: string;
  },
): ClientWorkspace | null {
  const state = loadNexoraState();
  const normalized = email.trim().toLowerCase();
  const client = state.clients.find((c) => c.email.toLowerCase() === normalized);
  if (!client) return null;

  client.domainRegistrar = updates.domainRegistrar.trim();
  client.domainStatus = updates.domainStatus.trim();
  client.hostingProvider = updates.hostingProvider.trim();
  client.paymentMerchantId = updates.paymentMerchantId.trim();
  client.accessNotes = updates.accessNotes.trim();

  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "CLIENT_ACCESS_UPDATED",
    detail: `${client.companyName} updated domain & hosting access details`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return client;
}

export function addEmployeeTask(input: {
  projectName: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate: string;
  employeeName: string;
}): EmployeeTaskItem {
  const state = loadNexoraState();
  const item: EmployeeTaskItem = {
    id: `tsk-${Date.now()}`,
    projectName: input.projectName,
    title: input.title.trim(),
    description: input.description.trim(),
    priority: input.priority,
    dueDate: input.dueDate,
    status: "TODO",
    employeeName: input.employeeName,
    updatedAt: new Date().toISOString(),
  };
  state.tasks.unshift(item);
  saveNexoraState(state);
  return item;
}

export function updateEmployeeTaskStatus(
  id: string,
  status: EmployeeTaskItem["status"],
): void {
  const state = loadNexoraState();
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;
  task.status = status;
  task.updatedAt = new Date().toISOString();
  saveNexoraState(state);
}

export function addWorkLog(input: {
  employeeEmail: string;
  employeeName: string;
  date: string;
  clockIn: string;
  clockOut: string;
  hoursWorked: string;
  summary: string;
  blockers: string;
}): WorkLogItem {
  const state = loadNexoraState();
  const item: WorkLogItem = {
    id: `wl-${Date.now()}`,
    employeeEmail: input.employeeEmail,
    employeeName: input.employeeName,
    date: input.date,
    clockIn: input.clockIn,
    clockOut: input.clockOut,
    hoursWorked: input.hoursWorked,
    summary: input.summary.trim(),
    blockers: input.blockers.trim() || "None",
    status: "SUBMITTED",
  };
  state.workLogs.unshift(item);
  state.notifications.unshift({
    id: `ntf-${Date.now()}`,
    title: "Daily Work Log Submitted",
    detail: `${item.employeeName} logged ${item.hoursWorked} on ${item.date}.`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return item;
}

export function addLeaveRequest(input: {
  employeeEmail: string;
  employeeName: string;
  leaveType: LeaveRequestItem["leaveType"];
  fromDate: string;
  toDate: string;
  reason: string;
}): LeaveRequestItem {
  const state = loadNexoraState();
  const item: LeaveRequestItem = {
    id: `lv-${Date.now()}`,
    employeeEmail: input.employeeEmail,
    employeeName: input.employeeName,
    leaveType: input.leaveType,
    fromDate: input.fromDate,
    toDate: input.toDate,
    reason: input.reason.trim(),
    status: "PENDING",
  };
  state.leaveRequests.unshift(item);
  saveNexoraState(state);
  return item;
}

export function decideLeaveRequest(
  id: string,
  status: "APPROVED" | "REJECTED",
): void {
  const state = loadNexoraState();
  const item = state.leaveRequests.find((l) => l.id === id);
  if (!item) return;
  item.status = status;
  saveNexoraState(state);
}

export function addInvoiceItem(input: {
  title: string;
  amount: string;
  dueDate: string;
}): InvoiceItem {
  const state = loadNexoraState();
  const seq = String(state.invoices.length + 1).padStart(3, "0");
  const item: InvoiceItem = {
    id: `inv-${Date.now()}`,
    invoiceNumber: `INV-${new Date().getFullYear()}-${seq}`,
    title: input.title.trim(),
    amount: input.amount.trim(),
    dueDate: input.dueDate,
    status: "PENDING",
  };
  state.invoices.unshift(item);
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "INVOICE_CREATED",
    detail: `${item.invoiceNumber} (${item.amount}) created`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return item;
}

export function updateInvoiceStatus(
  id: string,
  status: InvoiceItem["status"],
): void {
  const state = loadNexoraState();
  const inv = state.invoices.find((i) => i.id === id);
  if (!inv) return;
  inv.status = status;
  if (status === "PAID") {
    inv.paidAt = new Date().toISOString().slice(0, 10);
  }
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: `INVOICE_${status}`,
    detail: `${inv.invoiceNumber} marked as ${status}`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
}

export function toggleLaunchChecklistItem(id: string, verifier: string): void {
  const state = loadNexoraState();
  const item = state.launchChecklist.find((c) => c.id === id);
  if (!item) return;
  item.completed = !item.completed;
  item.verifiedBy = item.completed ? verifier : undefined;
  saveNexoraState(state);
}

export function changePortalPassword(
  role: "client" | "employee",
  email: string,
  currentPassword: string,
  newPassword: string,
): { ok: boolean; error?: string } {
  if (newPassword.length < 6) {
    return { ok: false, error: "New password must be at least 6 characters." };
  }
  const state = loadNexoraState();
  const normalized = email.trim().toLowerCase();

  if (role === "client") {
    const client = state.clients.find((c) => c.email.toLowerCase() === normalized);
    if (!client || client.password !== currentPassword) {
      return { ok: false, error: "Current password is incorrect." };
    }
    client.password = newPassword;
  } else {
    const emp = state.employees.find((e) => e.email.toLowerCase() === normalized);
    if (!emp || emp.password !== currentPassword) {
      return { ok: false, error: "Current password is incorrect." };
    }
    emp.password = newPassword;
  }

  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "PASSWORD_CHANGED",
    detail: `${role.toUpperCase()} (${normalized}) updated their password`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return { ok: true };
}

export function authenticateClient(
  email: string,
  password: string,
): ClientWorkspace | null {
  const state = loadNexoraState();
  const normalized = email.trim().toLowerCase();
  const match = state.clients.find(
    (c) => c.email.toLowerCase() === normalized && c.password === password && c.status === "ACTIVE",
  );
  return match ?? null;
}

export function authenticateEmployee(
  email: string,
  password: string,
): EmployeeAccount | null {
  const state = loadNexoraState();
  const normalized = email.trim().toLowerCase();
  const match = state.employees.find(
    (e) => e.email.toLowerCase() === normalized && e.password === password && e.status === "ACTIVE",
  );
  return match ?? null;
}

export function addProjectItem(input: {
  name: string;
  tenantId: string;
  employeeId: string;
}): ProjectItem {
  const state = loadNexoraState();
  const tenant = state.clients.find((c) => c.id === input.tenantId) ?? state.clients[0];
  const employee =
    state.employees.find((e) => e.id === input.employeeId) ?? state.employees[0];

  const project: ProjectItem = {
    id: `proj-${Date.now()}`,
    name: input.name.trim(),
    tenantId: tenant?.id ?? "tenant-acme",
    tenantSlug: tenant?.slug ?? "acme",
    companyName: tenant?.companyName ?? "Acme Corp",
    employeeId: employee?.id ?? "emp-1",
    employeeName: employee?.name ?? "Unassigned",
    employeeEmail: employee?.email ?? "",
    progress: 0,
    startApproved: false,
    midApproved: false,
    messages: [],
    createdAt: new Date().toISOString(),
  };

  state.projects.unshift(project);
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "PROJECT_CREATED",
    detail: `${project.name} (${project.companyName}) assigned to ${project.employeeName} — awaiting Admin start approval`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return project;
}

export function approveProjectStart(projectId: string): void {
  const state = loadNexoraState();
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return;
  project.startApproved = true;
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "ADMIN_APPROVED_START",
    detail: `Admin approved project start for ${project.name}`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
}

export function approveProjectMid(projectId: string): void {
  const state = loadNexoraState();
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return;
  project.midApproved = true;
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "ADMIN_APPROVED_50_PERCENT",
    detail: `Admin granted >50% continuation permission for ${project.name}`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
}

export function updateProjectProgress(
  projectId: string,
  requestedProgress: number,
): { ok: boolean; error?: string } {
  const state = loadNexoraState();
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return { ok: false, error: "Project not found." };

  if (!project.startApproved) {
    return { ok: false, error: "Admin start approval is required before starting this project." };
  }

  const clamped = Math.max(0, Math.min(100, Math.round(requestedProgress)));
  if (clamped > 50 && !project.midApproved) {
    project.progress = 50;
    saveNexoraState(state);
    return {
      ok: false,
      error: "Progress reached 50%. Admin permission is required to continue past 50%.",
    };
  }

  project.progress = clamped;
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "PROGRESS_UPDATED",
    detail: `${project.name} progress updated to ${clamped}%`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return { ok: true };
}

export function addProjectMessage(
  projectId: string,
  input: { senderName: string; senderRole: "CLIENT" | "EMPLOYEE" | "ADMIN"; text: string },
): void {
  const state = loadNexoraState();
  const project = state.projects.find((p) => p.id === projectId);
  if (!project || !input.text.trim()) return;

  project.messages.push({
    id: `msg-${Date.now()}`,
    senderName: input.senderName,
    senderRole: input.senderRole,
    text: input.text.trim(),
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
}

export function getProjectStageLabel(project: ProjectItem): string {
  if (!project.startApproved) return "Awaiting Admin Start Approval";
  if (project.progress >= 100) return "Completed (100%)";
  if (project.progress >= 50 && !project.midApproved) return "Paused at 50% — Needs Admin Permission";
  return `In Progress (${project.progress}%)`;
}

export function addContractItem(input: {
  title: string;
  tenantId: string;
  amount: string;
  terms: string;
}): ContractItem {
  const state = loadNexoraState();
  const tenant = state.clients.find((c) => c.id === input.tenantId) ?? state.clients[0];

  const contract: ContractItem = {
    id: `ctr-${Date.now()}`,
    title: input.title.trim(),
    tenantId: tenant?.id ?? "tenant-acme",
    tenantSlug: tenant?.slug ?? "acme",
    companyName: tenant?.companyName ?? "Acme Corp",
    amount: input.amount.trim(),
    terms: input.terms.trim(),
    status: "DRAFT",
    createdAt: new Date().toISOString(),
  };

  state.contracts.unshift(contract);
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: "CONTRACT_CREATED",
    detail: `Contract "${contract.title}" created for ${contract.companyName}`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
  return contract;
}

export function updateContractStatus(
  contractId: string,
  status: ContractItem["status"],
): void {
  const state = loadNexoraState();
  const contract = state.contracts.find((c) => c.id === contractId);
  if (!contract) return;
  contract.status = status;
  state.activity.unshift({
    id: `act-${Date.now()}`,
    action: `CONTRACT_${status}`,
    detail: `Contract "${contract.title}" marked as ${status}`,
    createdAt: new Date().toISOString(),
  });
  saveNexoraState(state);
}
