import {
  ArrowLeft,
  Bell,
  Briefcase,
  Calendar,
  CalendarOff,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileSignature,
  FileUp,
  FolderKanban,
  Globe,
  LifeBuoy,
  Lock,
  LogOut,
  MessageSquare,
  PackageCheck,
  Printer,
  Receipt,
  Rocket,
  Send,
  ShieldAlert,
  ShieldCheck,
  Star,
  UserCircle,
  X,
} from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  loadUploadedContractPdfs,
  type UploadedContractPdf,
} from "../store/contractsStore";
import {
  addChangeRequest,
  addDeliverable,
  addEmployeeTask,
  addLeaveRequest,
  addMeeting,
  addProjectMessage,
  addSharedDocument,
  addWorkLog,
  changePortalPassword,
  decideDeliverable,
  getProjectStageLabel,
  loadNexoraState,
  markAllNotificationsRead,
  markMeetingCompleted,
  submitProjectFeedback,
  toggleLaunchChecklistItem,
  updateChangeRequestStatus,
  updateClientAccessDetails,
  updateClientProfile,
  updateEmployeeTaskStatus,
  updateProjectProgress,
  type InvoiceItem,
} from "../store/nexoraStore";

interface DemoSession {
  email: string;
  role: "client" | "employee";
  workspaceSlug: string;
}

type PortalTab =
  | "projects"
  | "tasks"
  | "worklog"
  | "deliverables"
  | "documents"
  | "meetings"
  | "contracts"
  | "invoices"
  | "requests"
  | "clientBrief"
  | "leaves"
  | "launch"
  | "security"
  | "access"
  | "profile";

export function PortalDashboardPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<DemoSession | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>("projects");
  const [state, setState] = useState(() => loadNexoraState());
  const [contractPdfs, setContractPdfs] = useState<UploadedContractPdf[]>(() =>
    loadUploadedContractPdfs(),
  );
  const [viewingPdf, setViewingPdf] = useState<UploadedContractPdf | null>(null);

  const [draftMessage, setDraftMessage] = useState<Record<string, string>>({});
  const [progressAlert, setProgressAlert] = useState<Record<string, string>>({});

  // Deliverable form (Employee) & comment (Client)
  const [delTitle, setDelTitle] = useState("");
  const [delUrl, setDelUrl] = useState("");
  const [delNotes, setDelNotes] = useState("");
  const [delComment, setDelComment] = useState<Record<string, string>>({});

  // Change request form (Client)
  const [crTitle, setCrTitle] = useState("");
  const [crPriority, setCrPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [crDescription, setCrDescription] = useState("");

  // Documents upload state
  const [docTitle, setDocTitle] = useState("");
  const [docFile, setDocFile] = useState<{
    name: string;
    size: number;
    dataUrl: string;
  } | null>(null);

  // Meetings state
  const [mtgTitle, setMtgTitle] = useState("");
  const [mtgDate, setMtgDate] = useState("");
  const [mtgTime, setMtgTime] = useState("11:00 AM");
  const [mtgLink, setMtgLink] = useState("https://meet.google.com");
  const [mtgAgenda, setMtgAgenda] = useState("");

  // Notifications & Feedback state
  const [notifOpen, setNotifOpen] = useState(false);
  const [ratingDraft, setRatingDraft] = useState<Record<string, number>>({});
  const [feedbackDraft, setFeedbackDraft] = useState<Record<string, string>>({});
  const [printingInvoice, setPrintingInvoice] = useState<InvoiceItem | null>(null);

  // Domain & Hosting Access state
  const [domainRegistrar, setDomainRegistrar] = useState("");
  const [domainStatus, setDomainStatus] = useState("Purchased — Ready to Point");
  const [hostingProvider, setHostingProvider] = useState("");
  const [paymentMerchantId, setPaymentMerchantId] = useState("");
  const [accessNotes, setAccessNotes] = useState("");
  const [accessSaved, setAccessSaved] = useState<string | null>(null);

  // Employee Tasks state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskPriority, setTaskPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("HIGH");
  const [taskDue, setTaskDue] = useState(() => new Date().toISOString().slice(0, 10));

  // Employee Work Log state
  const [wlDate, setWlDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [wlClockIn, setWlClockIn] = useState("09:30 AM");
  const [wlClockOut, setWlClockOut] = useState("06:30 PM");
  const [wlHours, setWlHours] = useState("8h 00m");
  const [wlSummary, setWlSummary] = useState("");
  const [wlBlockers, setWlBlockers] = useState("");

  // Employee Leave Request state
  const [lvType, setLvType] = useState<"Casual Leave" | "Sick Leave" | "Earned Leave">(
    "Casual Leave",
  );
  const [lvFrom, setLvFrom] = useState("");
  const [lvTo, setLvTo] = useState("");
  const [lvReason, setLvReason] = useState("");

  // In-Portal Change Password state
  const [currPwd, setCurrPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confPwd, setConfPwd] = useState("");
  const [pwdMsg, setPwdMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Client & Store Info state
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [logoDataUrl, setLogoDataUrl] = useState("");
  const [logoError, setLogoError] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [website, setWebsite] = useState("");
  const [privacyPolicy, setPrivacyPolicy] = useState("");
  const [refundPolicy, setRefundPolicy] = useState("");
  const [termsConditions, setTermsConditions] = useState("");
  const [brandColors, setBrandColors] = useState("");
  const [referenceSites, setReferenceSites] = useState("");
  const [productCategories, setProductCategories] = useState("");
  const [paymentGateway, setPaymentGateway] = useState("Razorpay");
  const [codEnabled, setCodEnabled] = useState(true);
  const [shippingDetails, setShippingDetails] = useState("");
  const [socialLinks, setSocialLinks] = useState("");
  const [notes, setNotes] = useState("");
  const [profileSaved, setProfileSaved] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Workspace Portal | Nexora by Gen Z Neural-X";
    const raw = sessionStorage.getItem("nexora_session");
    if (!raw) {
      navigate("/", { replace: true });
      return;
    }
    try {
      const parsed = JSON.parse(raw) as DemoSession;
      setSession(parsed);
      const fresh = loadNexoraState();
      setState(fresh);
      setContractPdfs(loadUploadedContractPdfs());

      if (parsed.role === "client") {
        const client = fresh.clients.find(
          (c) => c.email.toLowerCase() === parsed.email.toLowerCase(),
        );
        if (client) {
          setCompanyName(client.companyName);
          setContactPerson(client.contactPerson);
          setPhone(client.phone ?? "");
          setLogoDataUrl(client.logoDataUrl ?? "");
          setAddress(client.address ?? "");
          setGstNumber(client.gstNumber ?? "");
          setWebsite(client.website ?? "");
          setPrivacyPolicy(client.privacyPolicy ?? "");
          setRefundPolicy(client.refundPolicy ?? "");
          setTermsConditions(client.termsConditions ?? "");
          setBrandColors(client.brandColors ?? "");
          setReferenceSites(client.referenceSites ?? "");
          setProductCategories(client.productCategories ?? "");
          setPaymentGateway(client.paymentGateway ?? "Razorpay");
          setCodEnabled(client.codEnabled ?? true);
          setShippingDetails(client.shippingDetails ?? "");
          setSocialLinks(client.socialLinks ?? "");
          setNotes(client.notes ?? "");
          setDomainRegistrar(client.domainRegistrar ?? "");
          setDomainStatus(client.domainStatus ?? "Purchased — Ready to Point");
          setHostingProvider(client.hostingProvider ?? "");
          setPaymentMerchantId(client.paymentMerchantId ?? "");
          setAccessNotes(client.accessNotes ?? "");
        }
      }
    } catch {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  function refresh() {
    setState(loadNexoraState());
    setContractPdfs(loadUploadedContractPdfs());
  }

  function handleSignOut() {
    const isEmployee = session?.role === "employee";
    sessionStorage.removeItem("nexora_session");
    navigate(isEmployee ? "/employee" : "/", { replace: true });
  }

  function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    setLogoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLogoError("Please upload a valid image file (PNG, JPG, WebP, SVG).");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError("Logo image must be 2 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleProgressChange(projectId: string, nextValue: number) {
    const res = updateProjectProgress(projectId, nextValue);
    setProgressAlert((prev) => ({
      ...prev,
      [projectId]: res.ok ? "" : (res.error ?? "Blocked by Admin approval gate."),
    }));
    refresh();
  }

  function handleSendMessage(projectId: string, e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    const text = draftMessage[projectId] ?? "";
    if (!text.trim()) return;

    addProjectMessage(projectId, {
      senderName: session.email.split("@")[0] ?? session.email,
      senderRole: session.role === "employee" ? "EMPLOYEE" : "CLIENT",
      text,
    });
    setDraftMessage((prev) => ({ ...prev, [projectId]: "" }));
    refresh();
  }

  function handleAddDeliverable(e: FormEvent) {
    e.preventDefault();
    addDeliverable({
      projectName: state.projects[0]?.name ?? "Workspace Project",
      title: delTitle,
      previewUrl: delUrl,
      notes: delNotes,
    });
    setDelTitle("");
    setDelUrl("");
    setDelNotes("");
    refresh();
  }

  function handleAddChangeRequest(e: FormEvent) {
    e.preventDefault();
    addChangeRequest({
      title: crTitle,
      priority: crPriority,
      description: crDescription,
    });
    setCrTitle("");
    setCrDescription("");
    refresh();
  }

  function handleDocFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || file.size > 4 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDocFile({ name: file.name, size: file.size, dataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  function handleUploadDocument(e: FormEvent) {
    e.preventDefault();
    if (!docFile || !session) return;
    addSharedDocument({
      title: docTitle || docFile.name,
      fileName: docFile.name,
      fileSizeBytes: docFile.size,
      dataUrl: docFile.dataUrl,
      uploadedByRole: session.role === "employee" ? "EMPLOYEE" : "CLIENT",
    });
    setDocTitle("");
    setDocFile(null);
    refresh();
  }

  function handleScheduleMeeting(e: FormEvent) {
    e.preventDefault();
    addMeeting({
      title: mtgTitle,
      date: mtgDate,
      time: mtgTime,
      meetLink: mtgLink,
      agenda: mtgAgenda,
    });
    setMtgTitle("");
    setMtgDate("");
    setMtgAgenda("");
    refresh();
  }

  function handleAddTask(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    addEmployeeTask({
      projectName: state.projects[0]?.name ?? "Workspace Project",
      title: taskTitle,
      description: taskDesc,
      priority: taskPriority,
      dueDate: taskDue,
      employeeName: session.email.split("@")[0] ?? session.email,
    });
    setTaskTitle("");
    setTaskDesc("");
    refresh();
  }

  function handleAddWorkLog(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    addWorkLog({
      employeeEmail: session.email,
      employeeName: session.email.split("@")[0] ?? session.email,
      date: wlDate,
      clockIn: wlClockIn,
      clockOut: wlClockOut,
      hoursWorked: wlHours,
      summary: wlSummary,
      blockers: wlBlockers,
    });
    setWlSummary("");
    setWlBlockers("");
    refresh();
  }

  function handleApplyLeave(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    addLeaveRequest({
      employeeEmail: session.email,
      employeeName: session.email.split("@")[0] ?? session.email,
      leaveType: lvType,
      fromDate: lvFrom,
      toDate: lvTo,
      reason: lvReason,
    });
    setLvFrom("");
    setLvTo("");
    setLvReason("");
    refresh();
  }

  function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setPwdMsg(null);
    if (newPwd !== confPwd) {
      setPwdMsg({ type: "err", text: "New passwords do not match." });
      return;
    }
    const res = changePortalPassword(session.role, session.email, currPwd, newPwd);
    if (!res.ok) {
      setPwdMsg({ type: "err", text: res.error ?? "Unable to change password." });
      return;
    }
    setCurrPwd("");
    setNewPwd("");
    setConfPwd("");
    setPwdMsg({ type: "ok", text: "Your password has been updated successfully." });
  }

  function handleSaveAccess(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setAccessSaved(null);
    updateClientAccessDetails(session.email, {
      domainRegistrar,
      domainStatus,
      hostingProvider,
      paymentMerchantId,
      accessNotes,
    });
    refresh();
    setAccessSaved("Domain & hosting access details saved.");
  }

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setProfileSaved(null);
    updateClientProfile(session.email, {
      companyName,
      contactPerson,
      phone,
      logoDataUrl,
      address,
      gstNumber,
      website,
      privacyPolicy,
      refundPolicy,
      termsConditions,
      businessCategory: "",
      brandColors,
      referenceSites,
      productCategories,
      productCount: "",
      paymentGateway,
      codEnabled,
      shippingDetails,
      socialLinks,
      notes,
    });
    refresh();
    setProfileSaved("All your company & store details have been saved successfully.");
  }

  if (!session) {
    return null;
  }

  const isEmployee = session.role === "employee";

  const navItems: Array<{
    id: PortalTab;
    label: string;
    icon: typeof FolderKanban;
    clientOnly?: boolean;
    employeeOnly?: boolean;
  }> = [
    { id: "projects", label: "Projects & Chat", icon: FolderKanban },
    { id: "tasks", label: "Tasks & Sprint Board", icon: ClipboardList },
    { id: "worklog", label: "Work Log & Attendance", icon: Clock },
    { id: "deliverables", label: "Deliverables & Approvals", icon: PackageCheck },
    { id: "documents", label: "Documents & Assets", icon: FileUp },
    { id: "meetings", label: "Meetings & Calls", icon: Calendar },
    { id: "contracts", label: "Contracts", icon: FileSignature },
    { id: "invoices", label: "Invoices & Payments", icon: Receipt },
    { id: "requests", label: "Change Requests", icon: LifeBuoy },
    { id: "launch", label: "Go-Live QA Checklist", icon: Rocket },
    { id: "clientBrief", label: "Client Brief & Info", icon: Briefcase, employeeOnly: true },
    { id: "leaves", label: "Leave Requests", icon: CalendarOff, employeeOnly: true },
    { id: "access", label: "Domain & Hosting", icon: Globe, clientOnly: true },
    { id: "profile", label: "My Info / Details", icon: UserCircle, clientOnly: true },
    { id: "security", label: "Change Password", icon: ShieldCheck },
  ];

  const pageTitles: Record<PortalTab, string> = {
    projects: "Assigned Projects, Timeline & Chat",
    tasks: "Detailed Tasks & Sprint Progress",
    worklog: "Daily Work Log & Attendance",
    deliverables: "Deliverables & Client Approvals",
    documents: "Documents & Brand Assets",
    meetings: "Meeting & Call Schedule",
    contracts: "Uploaded Contracts",
    invoices: "Invoices & Payment History",
    requests: "Support & Change Requests",
    launch: "Go-Live QA & Launch Readiness Checklist",
    clientBrief: "Client Onboarding Brief & Store Requirements",
    leaves: "Employee Leave Requests",
    access: "Domain, Hosting & Payment Access",
    profile: "My Info & Store Details",
    security: "Account Security & Password",
  };

  const unreadNotifs = state.notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-[#F7F6FF] text-[#10143B] md:flex">
      {/* Left Side Menu (Fixed on desktop) */}
      <aside className="w-full border-b border-[#ECE8FF] bg-[#10143B] text-white md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <img
            src="/brand/gen-z-neural-x-logo.png"
            alt="Gen Z Neural-X"
            className="h-9 w-9 rounded-lg bg-white object-contain p-1"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">Nexora</p>
            <p className="truncate text-xs text-[#ECE8FF]/75">
              {isEmployee ? "Employee Portal" : "Client Portal"}
            </p>
          </div>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-4 md:flex-1 md:flex-col">
          {navItems
            .filter((item) => {
              if (item.clientOnly && isEmployee) return false;
              if (item.employeeOnly && !isEmployee) return false;
              return true;
            })
            .map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setProfileSaved(null);
                    setActiveTab(item.id);
                  }}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#5425E8] text-white"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="mb-3 truncate px-2 text-xs text-white/60">{session.email}</p>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1">
        <header className="flex items-center justify-between gap-4 border-b border-[#ECE8FF] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECE8FF] bg-white px-3 py-1.5 text-xs font-semibold text-[#10143B] hover:bg-[#F7F6FF]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
            <div>
              <h1 className="text-lg font-bold text-[#10143B]">{pageTitles[activeTab]}</h1>
              <p className="text-xs text-[#525466]">
                Workspace: {session.workspaceSlug} &middot; {session.email}
              </p>
            </div>
          </div>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center rounded-xl border border-[#ECE8FF] bg-white p-2 text-[#10143B] hover:bg-[#F7F6FF]"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#5425E8] text-[10px] font-bold text-white">
                  {unreadNotifs}
                </span>
              ) : null}
            </button>

            {notifOpen ? (
              <div className="absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-[#ECE8FF] bg-white p-4 shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold text-[#10143B]">Notifications</p>
                  <button
                    type="button"
                    onClick={() => {
                      markAllNotificationsRead();
                      refresh();
                    }}
                    className="text-[11px] font-semibold text-[#5425E8] hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {state.notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl p-2.5 text-xs ${
                        n.read ? "bg-[#F7F6FF]/60 text-[#525466]" : "bg-[#ECE8FF]/60 text-[#10143B]"
                      }`}
                    >
                      <p className="font-semibold">{n.title}</p>
                      <p className="mt-0.5 text-[11px]">{n.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </header>

        <main className="mx-auto max-w-5xl p-6">
          {activeTab === "projects" && (
            <div className="space-y-6">
              {state.projects.map((project) => {
                const needsStart = !project.startApproved;
                const needsMid =
                  project.startApproved && project.progress >= 50 && !project.midApproved;
                const alertMsg = progressAlert[project.id];

                const timelineSteps = [
                  { label: "Start Approved", done: project.startApproved },
                  { label: "Build (0-50%)", done: project.startApproved && project.progress >= 25 },
                  { label: "50% Admin Gate", done: project.midApproved },
                  { label: "Final QA (51-99%)", done: project.midApproved && project.progress >= 75 },
                  { label: "Completed (100%)", done: project.progress >= 100 },
                ];

                return (
                  <section
                    key={project.id}
                    className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs"
                  >
                    <div className="flex flex-col gap-4 border-b border-[#ECE8FF] pb-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <FolderKanban className="h-5 w-5 text-[#5425E8]" />
                          <h2 className="text-lg font-bold text-[#10143B]">{project.name}</h2>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              needsStart || needsMid
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {needsStart || needsMid ? (
                              <ShieldAlert className="h-3.5 w-3.5" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            <span>{getProjectStageLabel(project)}</span>
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#525466]">
                          Client: <strong>{project.companyName}</strong> &middot; Assigned
                          Employee: <strong>{project.employeeName}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="h-3 w-40 overflow-hidden rounded-full bg-[#ECE8FF]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#5425E8] to-[#713CFF] transition-all"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <span className="text-base font-bold text-[#5425E8]">
                          {project.progress}%
                        </span>
                      </div>
                    </div>

                    {/* Visual 5-Step Project Timeline Tracker */}
                    <div className="mt-4 grid gap-2 sm:grid-cols-5">
                      {timelineSteps.map((step, idx) => (
                        <div
                          key={step.label}
                          className={`rounded-xl border px-3 py-2 text-xs ${
                            step.done
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-[#ECE8FF] bg-[#F7F6FF] text-[#525466]"
                          }`}
                        >
                          <p className="font-semibold">
                            {idx + 1}. {step.label}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Employee Progress Controls */}
                    {isEmployee ? (
                      <div className="mt-4 rounded-xl bg-[#F7F6FF] p-4">
                        {needsStart ? (
                          <p className="flex items-center gap-2 text-xs font-medium text-amber-700">
                            <Lock className="h-4 w-4" />
                            <span>
                              Project cannot start yet — waiting for Master Admin Start Approval.
                            </span>
                          </p>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#10143B]">
                                Update Completion Percentage ({project.progress}%)
                              </span>
                              {needsMid ? (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                                  <Lock className="h-3.5 w-3.5" />
                                  <span>
                                    50% cap active — waiting for Admin &gt;50% permission
                                  </span>
                                </span>
                              ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {[0, 25, 50, 75, 100].map((pct) => (
                                <button
                                  key={pct}
                                  type="button"
                                  onClick={() => handleProgressChange(project.id, pct)}
                                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    project.progress === pct
                                      ? "bg-[#5425E8] text-white"
                                      : "border border-[#ECE8FF] bg-white text-[#10143B] hover:border-[#5425E8]"
                                  }`}
                                >
                                  {pct}%
                                </button>
                              ))}
                            </div>

                            {alertMsg ? (
                              <p className="text-xs font-medium text-[#EF4444]">{alertMsg}</p>
                            ) : null}
                          </div>
                        )}
                      </div>
                    ) : null}

                    {/* Client <-> Employee Conversation */}
                    <div className="mt-5">
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#525466]">
                        <MessageSquare className="h-3.5 w-3.5 text-[#5425E8]" />
                        <span>Project Conversation</span>
                      </p>

                      <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl bg-[#F7F6FF] p-3.5">
                        {project.messages.length === 0 ? (
                          <p className="text-xs text-[#525466]">
                            No messages yet. Start the conversation below.
                          </p>
                        ) : (
                          project.messages.map((m) => (
                            <div
                              key={m.id}
                              className="rounded-lg bg-white px-3.5 py-2 text-xs shadow-xs"
                            >
                              <span className="font-semibold text-[#5425E8]">
                                [{m.senderRole}] {m.senderName}:
                              </span>{" "}
                              <span className="text-[#10143B]">{m.text}</span>
                            </div>
                          ))
                        )}
                      </div>

                      <form
                        onSubmit={(e) => handleSendMessage(project.id, e)}
                        className="mt-3 flex gap-2"
                      >
                        <input
                          type="text"
                          value={draftMessage[project.id] ?? ""}
                          onChange={(e) =>
                            setDraftMessage((prev) => ({
                              ...prev,
                              [project.id]: e.target.value,
                            }))
                          }
                          placeholder={
                            isEmployee
                              ? "Reply to client..."
                              : "Message your assigned employee..."
                          }
                          className="flex-1 rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm text-[#10143B] focus:border-[#5425E8] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Send</span>
                        </button>
                      </form>
                    </div>

                    {/* Client Feedback & Star Rating */}
                    {!isEmployee ? (
                      <div className="mt-5 border-t border-[#ECE8FF] pt-4">
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#10143B]">
                          <Star className="h-3.5 w-3.5 text-amber-500" />
                          <span>Project Feedback &amp; Rating</span>
                        </p>
                        {project.feedback ? (
                          <div className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                            <strong>Rated {project.feedback.rating}/5:</strong>{" "}
                            {project.feedback.comment}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() =>
                                    setRatingDraft((prev) => ({ ...prev, [project.id]: star }))
                                  }
                                  className={`rounded-lg px-2 py-1 text-xs font-bold ${
                                    (ratingDraft[project.id] ?? 5) >= star
                                      ? "bg-amber-100 text-amber-700"
                                      : "bg-[#F7F6FF] text-[#525466]"
                                  }`}
                                >
                                  ★ {star}
                                </button>
                              ))}
                            </div>
                            <input
                              type="text"
                              value={feedbackDraft[project.id] ?? ""}
                              onChange={(e) =>
                                setFeedbackDraft((prev) => ({
                                  ...prev,
                                  [project.id]: e.target.value,
                                }))
                              }
                              placeholder="Share your feedback..."
                              className="flex-1 rounded-xl border border-[#ECE8FF] px-3 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                submitProjectFeedback(
                                  project.id,
                                  ratingDraft[project.id] ?? 5,
                                  feedbackDraft[project.id] ?? "Great work!",
                                );
                                refresh();
                              }}
                              className="rounded-xl bg-[#5425E8] px-3.5 py-1.5 text-xs font-semibold text-white"
                            >
                              Submit Rating
                            </button>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </section>
                );
              })}
            </div>
          )}

          {activeTab === "tasks" && (
            <div className="space-y-6">
              {isEmployee ? (
                <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                  <h2 className="text-base font-bold text-[#10143B]">Add Detailed Sprint Task</h2>
                  <form onSubmit={handleAddTask} className="mt-4 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="Task Title"
                        className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                      />
                      <select
                        value={taskPriority}
                        onChange={(e) =>
                          setTaskPriority(e.target.value as "LOW" | "MEDIUM" | "HIGH")
                        }
                        className="rounded-xl border border-[#ECE8FF] bg-white px-3.5 py-2 text-sm"
                      >
                        <option value="HIGH">High Priority</option>
                        <option value="MEDIUM">Medium Priority</option>
                        <option value="LOW">Low Priority</option>
                      </select>
                      <input
                        type="date"
                        required
                        value={taskDue}
                        onChange={(e) => setTaskDue(e.target.value)}
                        className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={taskDesc}
                      onChange={(e) => setTaskDesc(e.target.value)}
                      placeholder="Detailed implementation steps and acceptance criteria..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#5425E8] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Add Task to Sprint Board
                    </button>
                  </form>
                </section>
              ) : null}

              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#10143B]">
                      Sprint Task Breakdown ({state.tasks.length})
                    </h2>
                    <p className="text-xs text-[#525466]">
                      {state.tasks.filter((t) => t.status === "DONE").length} of{" "}
                      {state.tasks.length} tasks completed
                    </p>
                  </div>
                </div>
                <div className="divide-y divide-[#ECE8FF]">
                  {state.tasks.map((t) => (
                    <div key={t.id} className="space-y-2 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#10143B]">{t.title}</p>
                          <p className="text-xs text-[#525466]">
                            {t.projectName} &middot; Assigned: {t.employeeName} &middot; Due:{" "}
                            {t.dueDate} &middot; Priority: <strong>{t.priority}</strong>
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            t.status === "DONE"
                              ? "bg-emerald-50 text-emerald-700"
                              : t.status === "IN_PROGRESS"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#525466]">{t.description}</p>
                      {isEmployee ? (
                        <div className="flex gap-1.5 pt-1">
                          {(["TODO", "IN_PROGRESS", "DONE"] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                updateEmployeeTaskStatus(t.id, st);
                                refresh();
                              }}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                t.status === st
                                  ? "bg-[#5425E8] text-white"
                                  : "border border-[#ECE8FF] text-[#525466]"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === "worklog" && (
            <div className="space-y-6">
              {isEmployee ? (
                <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                  <h2 className="text-base font-bold text-[#10143B]">
                    Submit Daily Attendance &amp; Work Log
                  </h2>
                  <form onSubmit={handleAddWorkLog} className="mt-4 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-4">
                      <input
                        type="date"
                        required
                        value={wlDate}
                        onChange={(e) => setWlDate(e.target.value)}
                        className="rounded-xl border border-[#ECE8FF] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={wlClockIn}
                        onChange={(e) => setWlClockIn(e.target.value)}
                        placeholder="Clock In (09:30 AM)"
                        className="rounded-xl border border-[#ECE8FF] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={wlClockOut}
                        onChange={(e) => setWlClockOut(e.target.value)}
                        placeholder="Clock Out (06:30 PM)"
                        className="rounded-xl border border-[#ECE8FF] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={wlHours}
                        onChange={(e) => setWlHours(e.target.value)}
                        placeholder="Hours (8h 00m)"
                        className="rounded-xl border border-[#ECE8FF] px-3 py-2 text-sm"
                      />
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={wlSummary}
                      onChange={(e) => setWlSummary(e.target.value)}
                      placeholder="Detailed summary of work completed today..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={wlBlockers}
                      onChange={(e) => setWlBlockers(e.target.value)}
                      placeholder="Any blockers or client dependencies? (Optional)"
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#5425E8] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Submit Daily Work Log
                    </button>
                  </form>
                </section>
              ) : null}

              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">
                  Team Daily Work Updates ({state.workLogs.length})
                </h2>
                <div className="mt-4 divide-y divide-[#ECE8FF]">
                  {state.workLogs.map((wl) => (
                    <div key={wl.id} className="space-y-1.5 py-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#10143B]">
                          {wl.date} &middot; {wl.employeeName}
                        </p>
                        <span className="rounded-full bg-[#ECE8FF] px-3 py-1 font-semibold text-[#5425E8]">
                          {wl.clockIn} – {wl.clockOut} ({wl.hoursWorked})
                        </span>
                      </div>
                      <p className="text-[#10143B]">{wl.summary}</p>
                      <p className="text-[#525466]">
                        <strong>Blockers / Notes:</strong> {wl.blockers}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === "clientBrief" && isEmployee ? (
            <div className="space-y-6">
              {state.clients.map((client) => (
                <section
                  key={client.id}
                  className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs"
                >
                  <div className="flex items-center gap-3 border-b border-[#ECE8FF] pb-4">
                    {client.logoDataUrl ? (
                      <img
                        src={client.logoDataUrl}
                        alt={client.companyName}
                        className="h-12 w-12 rounded-xl border border-[#ECE8FF] object-contain p-1"
                      />
                    ) : null}
                    <div>
                      <h2 className="text-base font-bold text-[#10143B]">{client.companyName}</h2>
                      <p className="text-xs text-[#525466]">
                        {client.contactPerson} &middot; {client.email} &middot; {client.phone}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                    <BriefField label="Business Address" value={client.address} />
                    <BriefField label="GST / Tax ID" value={client.gstNumber} />
                    <BriefField label="Website / Domain" value={client.website} />
                    <BriefField label="Brand Colors & Theme" value={client.brandColors} />
                    <BriefField label="Reference Websites" value={client.referenceSites} />
                    <BriefField label="Product Categories" value={client.productCategories} />
                    <BriefField label="Payment Gateway" value={client.paymentGateway} />
                    <BriefField label="Shipping & Delivery" value={client.shippingDetails} />
                    <BriefField label="Social Links" value={client.socialLinks} />
                    <BriefField label="Domain Registrar" value={client.domainRegistrar} />
                    <BriefField label="Hosting Provider" value={client.hostingProvider} />
                    <BriefField label="Privacy Policy" value={client.privacyPolicy} />
                    <BriefField label="Refund Policy" value={client.refundPolicy} />
                    <BriefField label="Additional Notes" value={client.notes} />
                  </div>
                </section>
              ))}
            </div>
          ) : null}

          {activeTab === "leaves" && isEmployee ? (
            <div className="space-y-6">
              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">Apply for Leave</h2>
                <form onSubmit={handleApplyLeave} className="mt-4 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <select
                      value={lvType}
                      onChange={(e) =>
                        setLvType(
                          e.target.value as "Casual Leave" | "Sick Leave" | "Earned Leave",
                        )
                      }
                      className="rounded-xl border border-[#ECE8FF] bg-white px-3.5 py-2 text-sm"
                    >
                      <option value="Casual Leave">Casual Leave</option>
                      <option value="Sick Leave">Sick Leave</option>
                      <option value="Earned Leave">Earned Leave</option>
                    </select>
                    <input
                      type="date"
                      required
                      value={lvFrom}
                      onChange={(e) => setLvFrom(e.target.value)}
                      className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                    />
                    <input
                      type="date"
                      required
                      value={lvTo}
                      onChange={(e) => setLvTo(e.target.value)}
                      className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={lvReason}
                    onChange={(e) => setLvReason(e.target.value)}
                    placeholder="Reason for leave..."
                    className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#5425E8] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Submit Leave Request
                  </button>
                </form>
              </section>

              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">
                  My Leave History ({state.leaveRequests.length})
                </h2>
                {state.leaveRequests.length === 0 ? (
                  <p className="mt-3 text-xs text-[#525466]">No leave requests submitted.</p>
                ) : (
                  <div className="mt-4 divide-y divide-[#ECE8FF]">
                    {state.leaveRequests.map((lv) => (
                      <div key={lv.id} className="flex items-center justify-between py-3 text-xs">
                        <div>
                          <p className="font-semibold text-[#10143B]">
                            {lv.leaveType} ({lv.fromDate} to {lv.toDate})
                          </p>
                          <p className="text-[#525466]">{lv.reason}</p>
                        </div>
                        <span className="rounded-full bg-[#ECE8FF] px-3 py-1 font-semibold text-[#5425E8]">
                          {lv.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : null}

          {activeTab === "launch" && (
            <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#10143B]">
                    Go-Live QA &amp; Launch Readiness
                  </h2>
                  <p className="text-xs text-[#525466]">
                    {state.launchChecklist.filter((c) => c.completed).length} of{" "}
                    {state.launchChecklist.length} launch checks verified (
                    {Math.round(
                      (state.launchChecklist.filter((c) => c.completed).length /
                        Math.max(1, state.launchChecklist.length)) *
                        100,
                    )}
                    % ready)
                  </p>
                </div>
              </div>
              <div className="divide-y divide-[#ECE8FF]">
                {state.launchChecklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#10143B]">
                        <span className="mr-2 rounded bg-[#ECE8FF] px-2 py-0.5 text-[11px] text-[#5425E8]">
                          {item.category}
                        </span>
                        {item.label}
                      </p>
                      {item.verifiedBy ? (
                        <p className="mt-0.5 text-[11px] text-[#525466]">
                          Verified by {item.verifiedBy}
                        </p>
                      ) : null}
                    </div>
                    {isEmployee ? (
                      <button
                        type="button"
                        onClick={() => {
                          toggleLaunchChecklistItem(
                            item.id,
                            session.email.split("@")[0] ?? session.email,
                          );
                          refresh();
                        }}
                        className={`rounded-xl px-3 py-1.5 font-semibold ${
                          item.completed
                            ? "bg-emerald-600 text-white"
                            : "border border-[#ECE8FF] text-[#10143B]"
                        }`}
                      >
                        {item.completed ? "Verified ✓" : "Mark Verified"}
                      </button>
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 font-semibold ${
                          item.completed
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {item.completed ? "Verified" : "Pending"}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "security" && (
            <section className="max-w-md rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-[#10143B]">Change Password</h2>
              <p className="mt-1 text-xs text-[#525466]">
                Update your portal sign-in password anytime.
              </p>
              <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
                {pwdMsg ? (
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs ${
                      pwdMsg.type === "ok"
                        ? "border border-emerald-500/30 bg-emerald-50 text-emerald-700"
                        : "border border-red-300 bg-red-50 text-red-700"
                    }`}
                  >
                    {pwdMsg.text}
                  </div>
                ) : null}
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#10143B]">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currPwd}
                    onChange={(e) => setCurrPwd(e.target.value)}
                    className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#10143B]">
                    New Password (min 6 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#10143B]">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confPwd}
                    onChange={(e) => setConfPwd(e.target.value)}
                    className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Update Password
                </button>
              </form>
            </section>
          )}

          {activeTab === "deliverables" && (
            <div className="space-y-6">
              {isEmployee ? (
                <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                  <h2 className="text-base font-bold text-[#10143B]">Submit New Deliverable</h2>
                  <form onSubmit={handleAddDeliverable} className="mt-4 grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={delTitle}
                      onChange={(e) => setDelTitle(e.target.value)}
                      placeholder="Deliverable Title"
                      className="rounded-xl border border-[#ECE8FF] px-3 py-2 text-sm"
                    />
                    <input
                      type="url"
                      required
                      value={delUrl}
                      onChange={(e) => setDelUrl(e.target.value)}
                      placeholder="Preview / Staging URL"
                      className="rounded-xl border border-[#ECE8FF] px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={delNotes}
                      onChange={(e) => setDelNotes(e.target.value)}
                      placeholder="Notes for client"
                      className="rounded-xl border border-[#ECE8FF] px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#5425E8] px-4 py-2 text-xs font-semibold text-white sm:col-span-3 sm:w-fit"
                    >
                      Submit Deliverable
                    </button>
                  </form>
                </section>
              ) : null}

              <section className="space-y-4">
                {state.deliverables.map((del) => (
                  <div
                    key={del.id}
                    className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#5425E8]">{del.projectName}</p>
                        <h3 className="text-base font-bold text-[#10143B]">{del.title}</h3>
                        <p className="mt-1 text-xs text-[#525466]">{del.notes}</p>
                        <a
                          href={del.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#5425E8] hover:underline"
                        >
                          <span>Open Preview Link</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          del.status === "APPROVED"
                            ? "bg-emerald-50 text-emerald-700"
                            : del.status === "CHANGES_REQUESTED"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {del.status}
                      </span>
                    </div>

                    {del.clientComment ? (
                      <p className="mt-3 rounded-lg bg-[#F7F6FF] px-3 py-2 text-xs text-[#10143B]">
                        <strong>Client Feedback:</strong> {del.clientComment}
                      </p>
                    ) : null}

                    {!isEmployee && del.status === "PENDING_REVIEW" ? (
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ECE8FF] pt-4">
                        <input
                          type="text"
                          value={delComment[del.id] ?? ""}
                          onChange={(e) =>
                            setDelComment((prev) => ({ ...prev, [del.id]: e.target.value }))
                          }
                          placeholder="Optional feedback or change notes..."
                          className="flex-1 rounded-xl border border-[#ECE8FF] px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            decideDeliverable(del.id, "APPROVED", delComment[del.id]);
                            refresh();
                          }}
                          className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            decideDeliverable(del.id, "CHANGES_REQUESTED", delComment[del.id]);
                            refresh();
                          }}
                          className="rounded-xl border border-red-300 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Request Changes
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </section>
            </div>
          )}

          {activeTab === "documents" && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">
                  Upload Documents &amp; Brand Assets
                </h2>
                <form onSubmit={handleUploadDocument} className="mt-4 grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Document / Asset Title"
                    className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                  <input
                    type="file"
                    required
                    onChange={handleDocFileChange}
                    className="rounded-xl border border-dashed border-[#5425E8]/40 bg-[#F7F6FF] px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#5425E8] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Upload Asset
                  </button>
                </form>
              </section>

              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">
                  Shared Files ({state.sharedDocuments.length})
                </h2>
                {state.sharedDocuments.length === 0 ? (
                  <p className="mt-3 text-xs text-[#525466]">No files uploaded yet.</p>
                ) : (
                  <div className="mt-4 divide-y divide-[#ECE8FF]">
                    {state.sharedDocuments.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between py-3">
                        <div>
                          <p className="font-semibold text-[#10143B]">{doc.title}</p>
                          <p className="text-xs text-[#525466]">
                            {doc.fileName} ({Math.round(doc.fileSizeBytes / 1024)} KB) &middot;{" "}
                            {doc.uploadedByRole}
                          </p>
                        </div>
                        <a
                          href={doc.dataUrl}
                          download={doc.fileName}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#ECE8FF] px-3 py-1.5 text-xs font-semibold hover:bg-[#F7F6FF]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download</span>
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === "meetings" && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">Schedule a Meeting / Call</h2>
                <form onSubmit={handleScheduleMeeting} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={mtgTitle}
                    onChange={(e) => setMtgTitle(e.target.value)}
                    placeholder="Meeting Title"
                    className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                  <input
                    type="date"
                    required
                    value={mtgDate}
                    onChange={(e) => setMtgDate(e.target.value)}
                    className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={mtgTime}
                    onChange={(e) => setMtgTime(e.target.value)}
                    placeholder="Time (e.g. 11:00 AM)"
                    className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                  <input
                    type="url"
                    required
                    value={mtgLink}
                    onChange={(e) => setMtgLink(e.target.value)}
                    placeholder="Google Meet / Zoom URL"
                    className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={mtgAgenda}
                    onChange={(e) => setMtgAgenda(e.target.value)}
                    placeholder="Meeting Agenda"
                    className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#5425E8] px-4 py-2 text-xs font-semibold text-white sm:w-fit"
                  >
                    Schedule Call
                  </button>
                </form>
              </section>

              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">
                  Scheduled Calls ({state.meetings.length})
                </h2>
                <div className="mt-4 divide-y divide-[#ECE8FF]">
                  {state.meetings.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div>
                        <p className="font-semibold text-[#10143B]">{m.title}</p>
                        <p className="text-xs text-[#525466]">
                          {m.date} at {m.time} &middot; {m.agenda}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={m.meetLink}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl border border-[#ECE8FF] px-3 py-1.5 text-xs font-semibold text-[#5425E8] hover:bg-[#F7F6FF]"
                        >
                          Join Call
                        </a>
                        {m.status === "SCHEDULED" ? (
                          <button
                            type="button"
                            onClick={() => {
                              markMeetingCompleted(m.id);
                              refresh();
                            }}
                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Mark Completed
                          </button>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            COMPLETED
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === "contracts" && (
            <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-[#10143B]">
                Contract Documents ({contractPdfs.length})
              </h2>
              {contractPdfs.length === 0 ? (
                <p className="mt-4 text-xs text-[#525466]">
                  No contract PDFs uploaded by Admin yet.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#ECE8FF]">
                  {contractPdfs.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div>
                        <p className="font-semibold text-[#10143B]">{item.title}</p>
                        <p className="text-xs text-[#525466]">
                          {item.partyName} &middot; {item.fileName} &middot;{" "}
                          {new Date(item.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setViewingPdf(item)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#ECE8FF] px-3 py-1.5 text-xs font-medium hover:bg-[#F7F6FF]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View PDF</span>
                        </button>
                        <a
                          href={item.pdfDataUrl}
                          download={item.fileName}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#5425E8] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === "invoices" && (
            <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-[#10143B]">
                Invoices &amp; Payment Milestones
              </h2>
              <div className="mt-4 divide-y divide-[#ECE8FF]">
                {state.invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                  >
                    <div>
                      <p className="font-semibold text-[#10143B]">
                        {inv.invoiceNumber} &middot; {inv.title}
                      </p>
                      <p className="text-xs text-[#525466]">
                        Amount: <strong>{inv.amount}</strong> &middot; Due: {inv.dueDate}
                        {inv.paidAt ? ` • Paid on ${inv.paidAt}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          inv.status === "PAID"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {inv.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPrintingInvoice(inv)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#ECE8FF] px-3 py-1.5 text-xs font-medium hover:bg-[#F7F6FF]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Receipt / PDF</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "requests" && (
            <div className="space-y-6">
              {!isEmployee ? (
                <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                  <h2 className="text-base font-bold text-[#10143B]">
                    Raise a Change Request / Support Ticket
                  </h2>
                  <form onSubmit={handleAddChangeRequest} className="mt-4 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={crTitle}
                        onChange={(e) => setCrTitle(e.target.value)}
                        placeholder="Request Title (e.g. Add Coupon Code Support)"
                        className="rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                      />
                      <select
                        value={crPriority}
                        onChange={(e) =>
                          setCrPriority(e.target.value as "LOW" | "MEDIUM" | "HIGH")
                        }
                        className="rounded-xl border border-[#ECE8FF] bg-white px-3.5 py-2 text-sm"
                      >
                        <option value="LOW">Low Priority</option>
                        <option value="MEDIUM">Medium Priority</option>
                        <option value="HIGH">High Priority</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={crDescription}
                      onChange={(e) => setCrDescription(e.target.value)}
                      placeholder="Describe the requested change or support issue..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#5425E8] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Submit Request
                    </button>
                  </form>
                </section>
              ) : null}

              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">
                  All Requests ({state.changeRequests.length})
                </h2>
                <div className="mt-4 divide-y divide-[#ECE8FF]">
                  {state.changeRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div>
                        <p className="font-semibold text-[#10143B]">
                          {req.title}{" "}
                          <span className="ml-1 rounded bg-[#F7F6FF] px-2 py-0.5 text-[11px] text-[#5425E8]">
                            {req.priority}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-[#525466]">{req.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#ECE8FF] px-3 py-1 text-xs font-semibold text-[#5425E8]">
                          {req.status}
                        </span>
                        {isEmployee && req.status !== "RESOLVED" ? (
                          <button
                            type="button"
                            onClick={() => {
                              updateChangeRequestStatus(req.id, "RESOLVED");
                              refresh();
                            }}
                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Mark Resolved
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === "access" && !isEmployee ? (
            <section className="max-w-2xl rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-[#10143B]">
                Domain, Hosting &amp; Payment Gateway Details
              </h2>
              <p className="mt-1 text-xs text-[#525466]">
                Share your registrar, hosting provider, and merchant details for deployment.
              </p>

              <form onSubmit={handleSaveAccess} className="mt-5 space-y-4">
                {accessSaved ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
                    {accessSaved}
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="accReg"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Domain Registrar
                    </label>
                    <input
                      id="accReg"
                      type="text"
                      value={domainRegistrar}
                      onChange={(e) => setDomainRegistrar(e.target.value)}
                      placeholder="GoDaddy, Namecheap, Cloudflare..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="accDomStatus"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Domain Status
                    </label>
                    <select
                      id="accDomStatus"
                      value={domainStatus}
                      onChange={(e) => setDomainStatus(e.target.value)}
                      className="w-full rounded-xl border border-[#ECE8FF] bg-white px-3.5 py-2 text-sm"
                    >
                      <option value="Purchased — Ready to Point">Purchased — Ready to Point</option>
                      <option value="Not Purchased Yet">Not Purchased Yet</option>
                      <option value="Already Live">Already Live</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="accHost"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Hosting / Cloud Provider
                    </label>
                    <input
                      id="accHost"
                      type="text"
                      value={hostingProvider}
                      onChange={(e) => setHostingProvider(e.target.value)}
                      placeholder="Vercel, AWS, Hostinger..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="accMerch"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Payment Gateway Merchant ID
                    </label>
                    <input
                      id="accMerch"
                      type="text"
                      value={paymentMerchantId}
                      onChange={(e) => setPaymentMerchantId(e.target.value)}
                      placeholder="e.g. Razorpay Merchant ID"
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="accNotes"
                    className="mb-1 block text-xs font-medium text-[#10143B]"
                  >
                    DNS / Deployment Instructions
                  </label>
                  <textarea
                    id="accNotes"
                    rows={3}
                    value={accessNotes}
                    onChange={(e) => setAccessNotes(e.target.value)}
                    placeholder="Any DNS or deployment notes for our engineering team..."
                    className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Save Access Details
                </button>
              </form>
            </section>
          ) : null}

          {activeTab === "profile" && !isEmployee ? (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              {profileSaved ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
                  {profileSaved}
                </div>
              ) : null}

              {/* 1. Company, Logo & Contact Details */}
              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">
                  1. Company Identity &amp; Logo
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pCompany"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Company Name
                    </label>
                    <input
                      id="pCompany"
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pContact"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Client Name
                    </label>
                    <input
                      id="pContact"
                      type="text"
                      required
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pPhone"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Mobile Number
                    </label>
                    <input
                      id="pPhone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pGst"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      GST / Tax ID
                    </label>
                    <input
                      id="pGst"
                      type="text"
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value)}
                      placeholder="29ABCDE1234F1Z5"
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>

                  {/* Company Logo Image Upload */}
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pLogo"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Company Logo (Image Upload: PNG, JPG, WebP, SVG)
                    </label>
                    <div className="flex flex-wrap items-center gap-4">
                      <input
                        id="pLogo"
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="flex-1 rounded-xl border border-dashed border-[#5425E8]/40 bg-[#F7F6FF] px-3 py-2.5 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#5425E8] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                      />
                      {logoDataUrl ? (
                        <img
                          src={logoDataUrl}
                          alt="Company Logo Preview"
                          className="h-14 w-14 rounded-xl border border-[#ECE8FF] bg-white object-contain p-1"
                        />
                      ) : null}
                    </div>
                    {logoError ? (
                      <p className="mt-1 text-xs text-[#EF4444]">{logoError}</p>
                    ) : null}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pAddress"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Business Address
                    </label>
                    <textarea
                      id="pAddress"
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Full registered / store address with PIN code"
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              {/* 2. Website & Store Setup */}
              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">
                  2. Website &amp; Store Requirements
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pWebsite"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Website / Domain Name
                    </label>
                    <input
                      id="pWebsite"
                      type="text"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://mystore.com"
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pColors"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Brand Colors &amp; Theme Preference
                    </label>
                    <input
                      id="pColors"
                      type="text"
                      value={brandColors}
                      onChange={(e) => setBrandColors(e.target.value)}
                      placeholder="e.g. Purple & White, Minimal Luxury"
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pRefSites"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Reference Websites
                    </label>
                    <input
                      id="pRefSites"
                      type="text"
                      value={referenceSites}
                      onChange={(e) => setReferenceSites(e.target.value)}
                      placeholder="Links of websites you like"
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pProdCat"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Product Categories
                    </label>
                    <input
                      id="pProdCat"
                      type="text"
                      value={productCategories}
                      onChange={(e) => setProductCategories(e.target.value)}
                      placeholder="Men, Women, Accessories..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pGateway"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Payment Gateway Preference
                    </label>
                    <select
                      id="pGateway"
                      value={paymentGateway}
                      onChange={(e) => setPaymentGateway(e.target.value)}
                      className="w-full rounded-xl border border-[#ECE8FF] bg-white px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    >
                      <option value="Razorpay">Razorpay (UPI / Cards / NetBanking)</option>
                      <option value="Cashfree">Cashfree Payments</option>
                      <option value="Stripe">Stripe</option>
                      <option value="PayU">PayU</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <input
                      id="pCod"
                      type="checkbox"
                      checked={codEnabled}
                      onChange={(e) => setCodEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#5425E8]"
                    />
                    <label htmlFor="pCod" className="text-xs font-medium text-[#10143B]">
                      Enable Cash on Delivery (COD)
                    </label>
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pShipping"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Shipping, Delivery Zones &amp; Courier Partner
                    </label>
                    <textarea
                      id="pShipping"
                      rows={2}
                      value={shippingDetails}
                      onChange={(e) => setShippingDetails(e.target.value)}
                      placeholder="Pan-India delivery, Shiprocket / Delhivery, free shipping above ₹999..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pSocial"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Social Media Links (Instagram, Facebook, YouTube, WhatsApp)
                    </label>
                    <input
                      id="pSocial"
                      type="text"
                      value={socialLinks}
                      onChange={(e) => setSocialLinks(e.target.value)}
                      placeholder="Instagram: @mystore, Facebook: /mystore"
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              {/* 3. Policies & Legal Info */}
              <section className="rounded-2xl border border-[#ECE8FF] bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-[#10143B]">
                  3. Privacy Policy, Refund Policy &amp; Terms
                </h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="pPrivacy"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Privacy Policy (Details or Link)
                    </label>
                    <textarea
                      id="pPrivacy"
                      rows={3}
                      value={privacyPolicy}
                      onChange={(e) => setPrivacyPolicy(e.target.value)}
                      placeholder="Paste your Privacy Policy text or URL..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pRefund"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Return, Refund &amp; Cancellation Policy
                    </label>
                    <textarea
                      id="pRefund"
                      rows={2}
                      value={refundPolicy}
                      onChange={(e) => setRefundPolicy(e.target.value)}
                      placeholder="e.g. 7-day return/replacement policy for damaged items..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pTerms"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Terms &amp; Conditions
                    </label>
                    <textarea
                      id="pTerms"
                      rows={2}
                      value={termsConditions}
                      onChange={(e) => setTermsConditions(e.target.value)}
                      placeholder="Store terms & conditions..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pNotes"
                      className="mb-1 block text-xs font-medium text-[#10143B]"
                    >
                      Additional Notes / Custom Features
                    </label>
                    <textarea
                      id="pNotes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any other features or instructions for our team..."
                      className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2 text-sm focus:border-[#5425E8] focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95"
              >
                Save All Details
              </button>
            </form>
          ) : null}
        </main>
      </div>

      {/* Printable Invoice Receipt Modal */}
      {printingInvoice ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:static print:bg-white print:p-0">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl print:shadow-none">
            <div className="flex items-center justify-between border-b border-[#ECE8FF] pb-4">
              <div>
                <p className="text-base font-bold text-[#10143B]">Gen Z Neural-X &middot; Nexora</p>
                <p className="text-xs text-[#525466]">Invoice Receipt</p>
              </div>
              <button
                type="button"
                onClick={() => setPrintingInvoice(null)}
                className="rounded-lg p-1 text-[#525466] print:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <p>
                <strong>Invoice #:</strong> {printingInvoice.invoiceNumber}
              </p>
              <p>
                <strong>Description:</strong> {printingInvoice.title}
              </p>
              <p>
                <strong>Amount:</strong> {printingInvoice.amount}
              </p>
              <p>
                <strong>Due Date:</strong> {printingInvoice.dueDate}
              </p>
              <p>
                <strong>Status:</strong> {printingInvoice.status}
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#10143B] px-4 py-2 text-xs font-semibold text-white"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Inline PDF Viewer Modal */}
      {viewingPdf ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ECE8FF] bg-[#F7F6FF] px-5 py-3.5">
              <div>
                <p className="text-sm font-bold text-[#10143B]">{viewingPdf.title}</p>
                <p className="text-xs text-[#525466]">{viewingPdf.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingPdf(null)}
                aria-label="Close PDF viewer"
                className="rounded-lg p-1.5 text-[#525466] hover:bg-white hover:text-[#10143B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <iframe
              src={viewingPdf.pdfDataUrl}
              title={viewingPdf.title}
              className="h-full w-full flex-1"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function BriefField({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-xl bg-[#F7F6FF] p-3">
      <p className="font-semibold text-[#10143B]">{label}</p>
      <p className="mt-0.5 text-[#525466]">{value?.trim() ? value : "Not provided yet"}</p>
    </div>
  );
}
