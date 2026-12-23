import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminShell } from "../../components/AdminShell";
import { getProjectStageLabel, loadNexoraState } from "../../store/nexoraStore";

export function AdminDashboardPage() {
  const [state, setState] = useState(() => loadNexoraState());
  const [auditSearch, setAuditSearch] = useState("");

  useEffect(() => {
    document.title = "Operations Dashboard | Nexora Admin";
    setState(loadNexoraState());
  }, []);

  const pendingApprovals = state.projects.filter(
    (p) => !p.startApproved || (p.startApproved && p.progress >= 50 && !p.midApproved),
  ).length;
  const completedTasks = state.tasks.filter((t) => t.status === "DONE").length;
  const filteredActivity = state.activity.filter((a) => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return a.action.toLowerCase().includes(q) || a.detail.toLowerCase().includes(q);
  });

  return (
    <AdminShell
      title="Operations Dashboard"
      subtitle="Full visibility across clients, employees, workload analytics, approvals, and audit logs."
    >
      <div className="space-y-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="rounded-xl border border-[#E6E6EF] bg-white p-5">
            <p className="text-xs font-medium text-[#686875]">Total Clients</p>
            <p className="mt-2 text-2xl font-bold text-[#111116]">{state.clients.length}</p>
          </div>
          <div className="rounded-xl border border-[#E6E6EF] bg-white p-5">
            <p className="text-xs font-medium text-[#686875]">Total Employees</p>
            <p className="mt-2 text-2xl font-bold text-[#111116]">{state.employees.length}</p>
          </div>
          <div className="rounded-xl border border-[#E6E6EF] bg-white p-5">
            <p className="text-xs font-medium text-[#686875]">Active Projects</p>
            <p className="mt-2 text-2xl font-bold text-[#111116]">{state.projects.length}</p>
          </div>
          <div className="rounded-xl border border-[#E6E6EF] bg-white p-5">
            <p className="text-xs font-medium text-[#686875]">Tasks Completed</p>
            <p className="mt-2 text-2xl font-bold text-[#4935E8]">
              {completedTasks}/{state.tasks.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#E6E6EF] bg-white p-5">
            <p className="text-xs font-medium text-[#686875]">Work Logs</p>
            <p className="mt-2 text-2xl font-bold text-[#111116]">{state.workLogs.length}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
            <p className="text-xs font-medium text-amber-800">Pending Approvals</p>
            <p className="mt-2 text-2xl font-bold text-amber-900">{pendingApprovals}</p>
          </div>
        </div>

        <section className="rounded-xl border border-[#E6E6EF] bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#111116]">
              Project Progress &amp; Approval Gates
            </h2>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/admin/clients/new"
                className="rounded-lg bg-[#4935E8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3A28CC]"
              >
                + New Client
              </Link>
              <Link
                to="/admin/employees"
                className="rounded-lg border border-[#4935E8] px-3.5 py-2 text-xs font-semibold text-[#4935E8] hover:bg-[#4935E8]/5"
              >
                + New Employee
              </Link>
              <Link
                to="/admin/projects"
                className="rounded-lg border border-[#E6E6EF] px-3.5 py-2 text-xs font-semibold text-[#111116] hover:bg-[#F5F5FA]"
              >
                Manage Projects &amp; Approvals
              </Link>
            </div>
          </div>

          <div className="divide-y divide-[#E6E6EF]">
            {state.projects.map((p) => (
              <div
                key={p.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-[#111116]">{p.name}</p>
                  <p className="text-xs text-[#686875]">
                    Client: {p.companyName} &middot; Employee: {p.employeeName} &middot;{" "}
                    {getProjectStageLabel(p)}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#4935E8]">{p.progress}%</span>
              </div>
            ))}
          </div>
        </section>

        {/* Searchable Activity & Audit Log */}
        <section className="rounded-xl border border-[#E6E6EF] bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#111116]">
              Activity &amp; Security Audit Log ({filteredActivity.length})
            </h2>
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686875]" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter audit events..."
                className="w-full rounded-lg border border-[#E6E6EF] py-2 pl-9 pr-3 text-xs focus:border-[#4935E8] focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-72 divide-y divide-[#E6E6EF] overflow-y-auto">
            {filteredActivity.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <span className="rounded bg-[#F5F5FA] px-2 py-0.5 font-mono font-semibold text-[#4935E8]">
                    {item.action}
                  </span>
                  <span className="ml-2 text-[#111116]">{item.detail}</span>
                </div>
                <span className="shrink-0 text-[#686875]">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
