import { CheckCircle2, Lock, MessageSquare, ShieldAlert } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "../../components/AdminShell";
import {
  addProjectItem,
  addProjectMessage,
  approveProjectMid,
  approveProjectStart,
  getProjectStageLabel,
  loadNexoraState,
} from "../../store/nexoraStore";

export function AdminProjectsPage() {
  const [state, setState] = useState(() => loadNexoraState());
  const [name, setName] = useState("");
  const [tenantId, setTenantId] = useState(() => loadNexoraState().clients[0]?.id ?? "");
  const [employeeId, setEmployeeId] = useState(() => loadNexoraState().employees[0]?.id ?? "");
  const [adminNote, setAdminNote] = useState<Record<string, string>>({});

  useEffect(() => {
    document.title = "Projects & Approvals | Nexora Admin";
    setState(loadNexoraState());
  }, []);

  function refresh() {
    setState(loadNexoraState());
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    addProjectItem({ name, tenantId, employeeId });
    refresh();
    setName("");
  }

  function handleAdminMessage(projectId: string, e: FormEvent) {
    e.preventDefault();
    const text = adminNote[projectId] ?? "";
    if (!text.trim()) return;
    addProjectMessage(projectId, {
      senderName: "Master Admin",
      senderRole: "ADMIN",
      text,
    });
    setAdminNote((prev) => ({ ...prev, [projectId]: "" }));
    refresh();
  }

  return (
    <AdminShell
      title="Projects & Admin Approvals"
      subtitle="Assign clients to employees, approve project start & >50% continuation, and monitor all conversations."
    >
      <div className="space-y-8">
        {/* Create & Assign Project */}
        <section className="rounded-xl border border-[#E6E6EF] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#111116]">
            Create Project &amp; Assign Employee to Client
          </h2>
          <form onSubmit={handleCreate} className="mt-4 grid gap-4 md:grid-cols-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Project Name (e.g. Mobile App UI)"
              className="rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
            />

            <select
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              className="rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
            >
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  Client: {c.companyName}
                </option>
              ))}
            </select>

            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
            >
              {state.employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  Employee: {emp.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="rounded-lg bg-[#4935E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3A28CC]"
            >
              Create Project
            </button>
          </form>
        </section>

        {/* All Projects with Progress, Approval Gates, and Client-Employee Chat */}
        <div className="space-y-6">
          {state.projects.map((p) => {
            const needsStart = !p.startApproved;
            const needsMid = p.startApproved && p.progress >= 50 && !p.midApproved;
            return (
              <section key={p.id} className="rounded-xl border border-[#E6E6EF] bg-white p-6">
                <div className="flex flex-col gap-4 border-b border-[#E6E6EF] pb-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-[#111116]">{p.name}</h3>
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
                        <span>{getProjectStageLabel(p)}</span>
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#686875]">
                      Client: <strong>{p.companyName}</strong> ({p.tenantSlug}) &middot; Assigned
                      Employee: <strong>{p.employeeName}</strong> ({p.employeeEmail})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {needsStart ? (
                      <button
                        type="button"
                        onClick={() => {
                          approveProjectStart(p.id);
                          refresh();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#4935E8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3A28CC]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve Project Start</span>
                      </button>
                    ) : null}

                    {needsMid ? (
                      <button
                        type="button"
                        onClick={() => {
                          approveProjectMid(p.id);
                          refresh();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Approve &gt;50% Continuation</span>
                      </button>
                    ) : null}

                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-32 overflow-hidden rounded-full bg-[#ECE8FF]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#5425E8] to-[#713CFF]"
                          style={{ width: `${p.progress}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold text-[#111116]">{p.progress}%</span>
                    </div>
                  </div>
                </div>

                {/* Client <-> Employee Conversation Visible to Admin */}
                <div className="mt-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#686875]">
                    <MessageSquare className="h-3.5 w-3.5 text-[#4935E8]" />
                    <span>Client &amp; Employee Conversation ({p.messages.length})</span>
                  </p>
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg bg-[#F7F6FF] p-3">
                    {p.messages.length === 0 ? (
                      <p className="text-xs text-[#686875]">No messages yet.</p>
                    ) : (
                      p.messages.map((m) => (
                        <div key={m.id} className="rounded-lg bg-white px-3 py-2 text-xs shadow-xs">
                          <span className="font-semibold text-[#4935E8]">
                            [{m.senderRole}] {m.senderName}:
                          </span>{" "}
                          <span className="text-[#111116]">{m.text}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={(e) => handleAdminMessage(p.id, e)}
                    className="mt-3 flex gap-2"
                  >
                    <input
                      type="text"
                      value={adminNote[p.id] ?? ""}
                      onChange={(e) =>
                        setAdminNote((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="Send Admin instruction to Client & Employee..."
                      className="flex-1 rounded-lg border border-[#E6E6EF] px-3 py-2 text-xs focus:border-[#4935E8] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg border border-[#4935E8] px-3 py-2 text-xs font-semibold text-[#4935E8] hover:bg-[#4935E8]/5"
                    >
                      Send Note
                    </button>
                  </form>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </AdminShell>
  );
}
