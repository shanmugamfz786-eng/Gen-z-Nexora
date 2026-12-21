"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

interface OverviewResponse {
  summary: {
    totalClients: number;
    activeClients: number;
    pendingInvitations: number;
    activeProjects: number;
    pendingApprovals: number;
  };
  recentActivity: Array<{
    id: string;
    action: string;
    targetType: string;
    targetId: string | null;
    createdAt: string;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/overview");
        if (res.status === 401 || res.status === 403) {
          setError("Please sign in as Master Admin to view the operations dashboard.");
          return;
        }
        if (!res.ok) {
          setError("Unable to load dashboard summary.");
          return;
        }
        const json = (await res.json()) as OverviewResponse;
        if (active) setData(json);
      } catch {
        if (active) setError("Network error loading dashboard.");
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
    <AdminShell
      title="Operations Dashboard"
      subtitle="Overview of client workspaces, invitations, and recent security audit events."
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-[#E6E6EF] bg-white" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#C03945]/30 bg-white p-6">
          <p className="text-sm font-medium text-[#C03945]">{error}</p>
          <Link
            href="/admin/login"
            className="mt-4 inline-block rounded-lg bg-[#4935E8] px-4 py-2 text-sm font-semibold text-white"
          >
            Go to Admin Sign In
          </Link>
        </div>
      ) : data ? (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="Total Clients" value={data.summary.totalClients} />
            <SummaryCard label="Active Clients" value={data.summary.activeClients} />
            <SummaryCard label="Pending Invitations" value={data.summary.pendingInvitations} />
            <SummaryCard label="Active Projects" value={data.summary.activeProjects} />
          </div>

          <section className="rounded-xl border border-[#E6E6EF] bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#111116]">Recent Activity</h2>
              <Link
                href="/admin/clients/new"
                className="rounded-lg bg-[#4935E8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#315BFF]"
              >
                + Create Client
              </Link>
            </div>

            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-[#686875]">No audit events recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[#E6E6EF]">
                {data.recentActivity.map((item) => (
                  <li key={item.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <span className="font-medium text-[#111116]">{item.action}</span>
                      <span className="ml-2 text-[#686875]">
                        ({item.targetType}
                        {item.targetId ? ` · ${item.targetId.slice(0, 8)}` : ""})
                      </span>
                    </div>
                    <span className="text-xs text-[#686875]">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </AdminShell>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[#E6E6EF] bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-[#686875]">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-[#111116]">{value}</p>
    </div>
  );
}
