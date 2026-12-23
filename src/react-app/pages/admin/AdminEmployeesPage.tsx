import { Edit3, Eye, EyeOff } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "../../components/AdminShell";
import {
  addEmployeeAccount,
  decideLeaveRequest,
  loadNexoraState,
  updateEmployeeAccount,
  type EmployeeAccount,
} from "../../store/nexoraStore";

export function AdminEmployeesPage() {
  const [state, setState] = useState(() => loadNexoraState());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Employees | Nexora Admin";
    setState(loadNexoraState());
  }, []);

  function startEdit(emp: EmployeeAccount) {
    setEditingId(emp.id);
    setName(emp.name);
    setEmail(emp.email);
    setPassword("");
    setError(null);
    setMessage(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setName("");
    setEmail("");
    setPassword("");
    setError(null);
  }

  function handleSubmitEmployee(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);

    const fresh = loadNexoraState();
    const normalizedEmail = email.trim().toLowerCase();
    const duplicate = fresh.employees.some(
      (emp) => emp.email.toLowerCase() === normalizedEmail && emp.id !== editingId,
    );
    if (duplicate) {
      setError("Another employee with this company email is already registered.");
      return;
    }

    if (editingId) {
      if (password && password.length < 6) {
        setError("New password must be at least 6 characters.");
        return;
      }
      const updated = updateEmployeeAccount(editingId, {
        name,
        email,
        password: password || undefined,
      });
      setState(loadNexoraState());
      setMessage(
        updated
          ? `Updated "${updated.name}" (${updated.email})${password ? " with new password" : ""}.`
          : "Employee updated.",
      );
      cancelEdit();
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    const defaultTenantId = fresh.clients[0]?.id ?? "tenant-acme";
    const created = addEmployeeAccount({
      name,
      email,
      password,
      tenantId: defaultTenantId,
    });
    setState(loadNexoraState());
    setMessage(
      `Employee "${created.name}" (${created.email}) created. They can now sign in at /employee.`,
    );
    setName("");
    setEmail("");
    setPassword("");
  }

  return (
    <AdminShell
      title="Employees"
      subtitle="Create or edit employee login credentials using Full Name, Company Email, and Password."
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E6E6EF] bg-white p-6 lg:col-span-5">
          <h2 className="text-lg font-semibold text-[#111116]">
            {editingId ? "Edit Employee" : "Create Employee"}
          </h2>
          <p className="mt-1 text-xs text-[#686875]">
            {editingId
              ? "Update employee details or set a new password if they forgot theirs."
              : "Only employees registered here can sign in on the Employee Login page (/employee)."}
          </p>

          <form onSubmit={handleSubmitEmployee} className="mt-5 space-y-4">
            {error ? (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            ) : null}
            {message ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
                {message}
              </div>
            ) : null}

            <div>
              <label htmlFor="empName" className="mb-1 block text-xs font-medium text-[#111116]">
                Full Name
              </label>
              <input
                id="empName"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Arjun Kumar"
                className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="empEmail" className="mb-1 block text-xs font-medium text-[#111116]">
                Company Email
              </label>
              <input
                id="empEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="arjun@genzneuralx.com"
                className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="empPassword"
                className="mb-1 block text-xs font-medium text-[#111116]"
              >
                {editingId ? "New Password (optional)" : "Password"}
              </label>
              <div className="relative">
                <input
                  id="empPassword"
                  type={showPassword ? "text" : "password"}
                  required={!editingId}
                  minLength={editingId && !password ? undefined : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    editingId ? "Leave blank to keep current password" : "Min 6 characters"
                  }
                  className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 pr-10 text-sm focus:border-[#4935E8] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#686875] hover:text-[#111116]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#4935E8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3A28CC]"
              >
                {editingId ? "Update Employee" : "Create Employee"}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg border border-[#E6E6EF] px-4 py-2.5 text-sm font-semibold text-[#111116] hover:bg-[#F5F5FA]"
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-[#E6E6EF] bg-white p-6 lg:col-span-7">
          <h2 className="text-lg font-semibold text-[#111116]">
            Registered Employees ({state.employees.length})
          </h2>
          <div className="mt-4 divide-y divide-[#E6E6EF]">
            {state.employees.map((emp) => (
              <div key={emp.id} className="flex items-center justify-between gap-3 py-3.5">
                <div>
                  <p className="font-medium text-[#111116]">{emp.name}</p>
                  <p className="text-xs text-[#686875]">{emp.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                    {emp.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(emp)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs font-medium text-[#111116] hover:bg-[#F5F5FA]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Employee Leave Requests */}
      <section className="mt-8 rounded-xl border border-[#E6E6EF] bg-white p-6">
        <h2 className="text-lg font-semibold text-[#111116]">
          Employee Leave Requests ({state.leaveRequests.length})
        </h2>
        {state.leaveRequests.length === 0 ? (
          <p className="mt-3 text-xs text-[#686875]">No leave requests submitted yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-[#E6E6EF]">
            {state.leaveRequests.map((lv) => (
              <div
                key={lv.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#111116]">
                    {lv.employeeName} &middot; {lv.leaveType} ({lv.fromDate} to {lv.toDate})
                  </p>
                  <p className="mt-0.5 text-[#686875]">{lv.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#F5F5FA] px-2.5 py-0.5 font-semibold text-[#4935E8]">
                    {lv.status}
                  </span>
                  {lv.status === "PENDING" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          decideLeaveRequest(lv.id, "APPROVED");
                          setState(loadNexoraState());
                        }}
                        className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          decideLeaveRequest(lv.id, "REJECTED");
                          setState(loadNexoraState());
                        }}
                        className="rounded-lg border border-red-300 px-3 py-1 font-semibold text-red-600"
                      >
                        Reject
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AdminShell>
  );
}
