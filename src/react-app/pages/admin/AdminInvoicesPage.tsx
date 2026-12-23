import { Receipt } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "../../components/AdminShell";
import {
  addInvoiceItem,
  loadNexoraState,
  updateInvoiceStatus,
} from "../../store/nexoraStore";

export function AdminInvoicesPage() {
  const [state, setState] = useState(() => loadNexoraState());
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Invoices | Nexora Admin";
    setState(loadNexoraState());
  }, []);

  function refresh() {
    setState(loadNexoraState());
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    const created = addInvoiceItem({ title, amount, dueDate });
    refresh();
    setMessage(`Created ${created.invoiceNumber} (${created.amount}).`);
    setTitle("");
    setAmount("");
  }

  return (
    <AdminShell
      title="Invoices & Billing"
      subtitle="Create milestone invoices and manage payment statuses."
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E6E6EF] bg-white p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#111116]">
            <Receipt className="h-5 w-5 text-[#4935E8]" />
            <span>Create Invoice</span>
          </h2>
          <form onSubmit={handleCreate} className="mt-4 space-y-4">
            {message ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
                {message}
              </div>
            ) : null}
            <div>
              <label htmlFor="invTitle" className="mb-1 block text-xs font-medium text-[#111116]">
                Invoice Title / Milestone
              </label>
              <input
                id="invTitle"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Final Launch Milestone (30%)"
                className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="invAmt" className="mb-1 block text-xs font-medium text-[#111116]">
                Amount
              </label>
              <input
                id="invAmt"
                type="text"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="INR 35,400"
                className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="invDue" className="mb-1 block text-xs font-medium text-[#111116]">
                Due Date
              </label>
              <input
                id="invDue"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#4935E8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3A28CC]"
            >
              Create Invoice
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-[#E6E6EF] bg-white p-6 lg:col-span-7">
          <h2 className="text-lg font-semibold text-[#111116]">
            All Invoices ({state.invoices.length})
          </h2>
          <div className="mt-4 divide-y divide-[#E6E6EF]">
            {state.invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#111116]">
                    {inv.invoiceNumber} &middot; {inv.title}
                  </p>
                  <p className="text-[#686875]">
                    {inv.amount} &middot; Due: {inv.dueDate}
                    {inv.paidAt ? ` • Paid: ${inv.paidAt}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(["PENDING", "PAID", "OVERDUE"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        updateInvoiceStatus(inv.id, st);
                        refresh();
                      }}
                      className={`rounded-lg px-2.5 py-1 font-semibold ${
                        inv.status === st
                          ? st === "PAID"
                            ? "bg-emerald-600 text-white"
                            : st === "OVERDUE"
                              ? "bg-red-600 text-white"
                              : "bg-[#4935E8] text-white"
                          : "border border-[#E6E6EF] text-[#686875]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
