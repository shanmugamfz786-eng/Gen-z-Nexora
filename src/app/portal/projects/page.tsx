"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface PortalProject {
  id: string;
  projectCode: string;
  title: string;
  status: string;
  progress: number;
  dueDate: string | null;
}

export default function PortalProjectsPage() {
  const [projects, setProjects] = useState<PortalProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/portal/projects");
        if (!res.ok) {
          setError("Unable to load projects.");
          return;
        }
        const data = (await res.json()) as { items: PortalProject[] };
        if (active) setProjects(data.items);
      } catch {
        if (active) setError("Network error loading projects.");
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
          <h1 className="text-2xl font-semibold">Your Projects</h1>
          <Link
            href="/portal"
            className="rounded-lg border border-[#E6E6EF] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#F5F5FA]"
          >
            Back to Dashboard
          </Link>
        </div>

        {loading ? (
          <div className="h-40 animate-pulse rounded-2xl border border-[#E6E6EF] bg-white" />
        ) : error ? (
          <div className="rounded-2xl border border-[#C03945]/30 bg-white p-6 text-sm text-[#C03945]">
            {error}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E6EF] bg-white p-8 text-center text-sm text-[#686875]">
            No active projects assigned to your workspace yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {projects.map((p) => (
              <Link
                key={p.id}
                href={`/portal/projects/${p.id}`}
                className="rounded-2xl border border-[#E6E6EF] bg-white p-5 transition-shadow hover:shadow-sm"
              >
                <p className="font-mono text-xs text-[#4935E8]">{p.projectCode}</p>
                <h2 className="mt-1 text-lg font-semibold">{p.title}</h2>
                <p className="mt-1 text-xs text-[#686875]">Status: {p.status}</p>
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F5F5FA]">
                  <div
                    className="h-full bg-[#4935E8]"
                    style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-[#686875]">{p.progress}% complete</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
