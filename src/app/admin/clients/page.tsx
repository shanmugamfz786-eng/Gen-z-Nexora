"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

interface ClientItem {
  id: string;
  companyName: string;
  slug: string;
  contactPerson: string;
  email: string;
  phone: string;
  status: string;
  profileStatus: string;
  createdAt: string;
  invitations: Array<{
    id: string;
    deliveryStatus: string;
    expiresAt: string;
    consumedAt: string | null;
    revokedAt: string | null;
  }>;
}

export default function AdminClientsPage() {
  const [items, setItems] = useState<ClientItem[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: "20" });
      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);

      const res = await fetch(`/api/admin/clients?${params.toString()}`);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(body?.error?.message ?? "Unable to load clients");
        return;
      }
      const data = (await res.json()) as {
        items: ClientItem[];
        pagination: { totalPages: number };
      };
      setItems(data.items);
      setTotalPages(data.pagination.totalPages);
    } catch {
      setError("Network error while loading clients.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  async function handleResend(tenantId: string) {
    setBusyId(tenantId);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/clients/${tenantId}/resend-invitation`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        deliveryStatus?: string;
        deliveryError?: string | null;
        error?: { message?: string };
      };
      if (!res.ok) {
        setError(data.error?.message ?? "Failed to resend invitation");
        return;
      }
      setNotice(
        data.deliveryStatus === "SENT"
          ? "Invitation resent successfully."
          : `Invitation regenerated (${data.deliveryStatus}): ${data.deliveryError ?? "Check email config"}`,
      );
      await loadClients();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevoke(tenantId: string) {
    setBusyId(tenantId);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/clients/${tenantId}/revoke-invitation`, {
        method: "POST",
      });
      if (!res.ok) {
        setError("Failed to revoke active invitations");
        return;
      }
      setNotice("Active invitations revoked.");
      await loadClients();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminShell title="Clients" subtitle="Provisioned client workspaces and invitation statuses.">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search company, contact, email, or slug..."
            className="w-full max-w-sm rounded-lg border border-[#E6E6EF] bg-white px-3.5 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
          />
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            aria-label="Filter by status"
            className="rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
          >
            <option value="">All statuses</option>
            <option value="PENDING_INVITATION">Pending Invitation</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <Link
          href="/admin/clients/new"
          className="inline-flex items-center justify-center rounded-lg bg-[#4935E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#315BFF]"
        >
          + Create Client
        </Link>
      </div>

      {notice ? (
        <div className="mb-4 rounded-lg border border-[#16845B]/30 bg-[#16845B]/10 px-4 py-3 text-sm text-[#16845B]">
          {notice}
        </div>
      ) : null}

      {error ? (
        <div className="mb-4 rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-4 py-3 text-sm text-[#C03945]">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-[#E6E6EF] bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#686875]">Loading clients...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#686875]">
            No clients found. Create your first client workspace to send an invitation.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E6E6EF] bg-[#F5F5FA] text-xs uppercase text-[#686875]">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Subdomain</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Invitation</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6EF]">
              {items.map((client) => {
                const latestInvite = client.invitations[0];
                return (
                  <tr key={client.id} className="hover:bg-[#F5F5FA]/60">
                    <td className="px-4 py-3 font-medium text-[#111116]">{client.companyName}</td>
                    <td className="px-4 py-3 text-[#686875]">
                      <div>{client.contactPerson}</div>
                      <div className="text-xs">{client.email}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#4935E8]">{client.slug}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-[#F5F5FA] px-2.5 py-0.5 text-xs font-medium text-[#111116]">
                        {client.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#686875]">
                      {latestInvite
                        ? latestInvite.revokedAt
                          ? "REVOKED"
                          : latestInvite.consumedAt
                            ? "CONSUMED"
                            : latestInvite.deliveryStatus
                        : "NONE"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/clients/${client.id}/branding`}
                          className="rounded-md border border-[#E6E6EF] px-2.5 py-1 text-xs font-medium hover:bg-[#F5F5FA]"
                        >
                          Branding
                        </Link>
                        {client.status === "PENDING_INVITATION" ? (
                          <>
                            <button
                              type="button"
                              disabled={busyId === client.id}
                              onClick={() => handleResend(client.id)}
                              className="rounded-md border border-[#E6E6EF] px-2.5 py-1 text-xs font-medium hover:bg-[#F5F5FA] disabled:opacity-50"
                            >
                              Resend
                            </button>
                            <button
                              type="button"
                              disabled={busyId === client.id}
                              onClick={() => handleRevoke(client.id)}
                              className="rounded-md border border-[#C03945]/30 px-2.5 py-1 text-xs font-medium text-[#C03945] hover:bg-[#C03945]/10 disabled:opacity-50"
                            >
                              Revoke
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-[#686875]">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-md border border-[#E6E6EF] bg-white px-3 py-1.5 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-md border border-[#E6E6EF] bg-white px-3 py-1.5 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </AdminShell>
  );
}
