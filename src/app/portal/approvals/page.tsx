"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface ApprovalItem {
  id: string;
  title: string;
  status: string;
  comment: string | null;
  submittedAt: string;
}

export default function PortalApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/portal/approvals");
      if (!res.ok) {
        setError("Unable to load approvals.");
        return;
      }
      const data = (await res.json()) as { items: ApprovalItem[] };
      setApprovals(data.items);
    } catch {
      setError("Network error loading approvals.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  async function decide(id: string, decision: "APPROVED" | "CHANGES_REQUESTED") {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/portal/approvals/${id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      if (!res.ok) {
        setError("Could not submit decision.");
        return;
      }
      await loadApprovals();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F5FA] px-6 py-10 text-[#111116]">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Deliverable Approvals</h1>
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
            <div className="p-8 text-center text-sm text-[#686875]">Loading approvals...</div>
          ) : approvals.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#686875]">
              No pending deliverable approvals.
            </div>
          ) : (
            <ul className="divide-y divide-[#E6E6EF]">
              {approvals.map((a) => (
                <li key={a.id} className="flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="font-medium">{a.title}</p>
                    <p className="text-xs text-[#686875]">
                      Status: <strong>{a.status}</strong> ·{" "}
                      {new Date(a.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  {a.status === "PENDING" ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === a.id}
                        onClick={() => decide(a.id, "APPROVED")}
                        className="rounded-lg bg-[#16845B] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === a.id}
                        onClick={() => decide(a.id, "CHANGES_REQUESTED")}
                        className="rounded-lg border border-[#B7791F] px-3 py-1.5 text-xs font-semibold text-[#B7791F]"
                      >
                        Request Changes
                      </button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
