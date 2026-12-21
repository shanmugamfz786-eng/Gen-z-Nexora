"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  currency: string;
  totalAmount: number;
  dueDate: string;
  status: string;
}

export default function PortalInvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/portal/invoices");
        if (!res.ok) {
          setError("Unable to load invoices.");
          return;
        }
        const data = (await res.json()) as { items: InvoiceItem[] };
        if (active) setInvoices(data.items);
      } catch {
        if (active) setError("Network error loading invoices.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#F5F5FA] px-6 py-10 text-[#111116]">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Invoices & Payments</h1>
          <Link
            href="/portal"
            className="rounded-lg border border-[#E6E6EF] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#F5F5FA]"
          >
            Back to Dashboard
          </Link>
        </div>

        {error ? (
          <div className="rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-4 py-3 text-sm text-[#C03945]">
            {error}
          </div>
        ) : null}

        <div className="rounded-2xl border border-[#E6E6EF] bg-white">
          {loading ? (
            <div className="p-8 text-center text-sm text-[#686875]">Loading invoices...</div>
          ) : invoices.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#686875]">No invoices issued yet.</div>
          ) : (
            <ul className="divide-y divide-[#E6E6EF]">
              {invoices.map((inv) => (
                <li key={inv.id} className="flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="font-mono text-sm font-semibold">{inv.invoiceNumber}</p>
                    <p className="text-xs text-[#686875]">
                      Due: {new Date(inv.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {inv.currency} {inv.totalAmount.toFixed(2)}
                    </p>
                    <span className="inline-block rounded-full bg-[#F5F5FA] px-2.5 py-0.5 text-xs font-medium">
                      {inv.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
