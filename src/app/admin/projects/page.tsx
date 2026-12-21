"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

interface ProjectItem {
  id: string;
  tenantId: string;
  projectCode: string;
  title: string;
  status: string;
  progress: number;
  dueDate: string | null;
  tenant: { companyName: string; slug: string };
}

interface ClientOption {
  id: string;
  companyName: string;
}

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tenantId, setTenantId] = useState("");
  const [projectCode, setProjectCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, cliRes] = await Promise.all([
        fetch("/api/admin/projects"),
        fetch("/api/admin/clients?pageSize=50"),
      ]);
      if (!projRes.ok) {
        setError("Unable to load projects.");
        return;
      }
      const projJson = (await projRes.json()) as { items: ProjectItem[] };
      setProjects(projJson.items);

      if (cliRes.ok) {
        const cliJson = (await cliRes.json()) as { items: ClientOption[] };
        setClients(cliJson.items);
        if (cliJson.items[0] && !tenantId) {
          setTenantId(cliJson.items[0].id);
        }
      }
    } catch {
      setError("Network error loading projects.");
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, projectCode, title, description }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(data?.error?.message ?? "Could not create project.");
        return;
      }
      setProjectCode("");
      setTitle("");
      setDescription("");
      await loadData();
    } finally {
      setCreating(false);
    }
  }

  return (
    <AdminShell title="Projects" subtitle="Create client projects and track delivery progress.">
      {error ? (
        <div className="mb-4 rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-4 py-3 text-sm text-[#C03945]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-[#E6E6EF] bg-white p-5 lg:col-span-1"
        >
          <h2 className="text-base font-semibold">Create Project</h2>
          <div>
            <label htmlFor="tenantId" className="mb-1 block text-xs font-medium">
              Client
            </label>
            <select
              id="tenantId"
              required
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
            >
              <option value="">Select client...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="projectCode" className="mb-1 block text-xs font-medium">
              Project Code
            </label>
            <input
              id="projectCode"
              type="text"
              required
              value={projectCode}
              onChange={(e) => setProjectCode(e.target.value)}
              placeholder="PRJ-001"
              className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="title" className="mb-1 block text-xs font-medium">
              Title
            </label>
            <input
              id="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="AI Portal Implementation"
              className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="description" className="mb-1 block text-xs font-medium">
              Description
            </label>
            <textarea
              id="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-lg bg-[#4935E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#315BFF] disabled:opacity-60"
          >
            {creating ? "Creating..." : "Create Project"}
          </button>
        </form>

        <div className="rounded-xl border border-[#E6E6EF] bg-white lg:col-span-2">
          {loading ? (
            <div className="p-8 text-center text-sm text-[#686875]">Loading projects...</div>
          ) : projects.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#686875]">No projects created yet.</div>
          ) : (
            <ul className="divide-y divide-[#E6E6EF]">
              {projects.map((p) => (
                <li key={p.id} className="flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="text-xs font-mono text-[#4935E8]">
                      {p.projectCode} · {p.tenant.companyName}
                    </p>
                    <p className="font-medium text-[#111116]">{p.title}</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-full bg-[#F5F5FA] px-2.5 py-0.5 text-xs font-medium">
                      {p.status}
                    </span>
                    <p className="mt-1 text-xs text-[#686875]">{p.progress}% complete</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
