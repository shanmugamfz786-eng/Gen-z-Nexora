"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

interface ProjectDetail {
  id: string;
  projectCode: string;
  title: string;
  description: string | null;
  status: string;
  progress: number;
  milestones: Array<{
    id: string;
    title: string;
    description: string | null;
    status: string;
    dueDate: string | null;
  }>;
}

export default function PortalProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/portal/projects/${params.projectId}`);
        if (!res.ok) {
          setError("Project not found.");
          return;
        }
        const data = (await res.json()) as { project: ProjectDetail };
        if (active) setProject(data.project);
      } catch {
        if (active) setError("Network error loading project.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [params.projectId]);

  return (
    <main className="min-h-screen bg-[#F5F5FA] px-6 py-10 text-[#111116]">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link href="/portal/projects" className="text-sm font-medium text-[#4935E8] hover:underline">
          &larr; Back to Projects
        </Link>

        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl border border-[#E6E6EF] bg-white" />
        ) : error ? (
          <div className="rounded-2xl border border-[#C03945]/30 bg-white p-6 text-sm text-[#C03945]">
            {error}
          </div>
        ) : project ? (
          <>
            <section className="rounded-2xl border border-[#E6E6EF] bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-[#4935E8]">{project.projectCode}</p>
                  <h1 className="mt-1 text-2xl font-semibold">{project.title}</h1>
                </div>
                <Link
                  href={`/portal/projects/${project.id}/chat`}
                  className="rounded-lg bg-[#4935E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#315BFF]"
                >
                  Open Project Chat
                </Link>
              </div>
              {project.description ? (
                <p className="mt-2 text-sm text-[#686875]">{project.description}</p>
              ) : null}
              <div className="mt-4 flex items-center gap-4 text-sm">
                <span>
                  Status: <strong>{project.status}</strong>
                </span>
                <span>
                  Progress: <strong>{project.progress}%</strong>
                </span>
              </div>
            </section>

            <section className="rounded-2xl border border-[#E6E6EF] bg-white p-6">
              <h2 className="mb-4 text-lg font-semibold">Milestones</h2>
              {project.milestones.length === 0 ? (
                <p className="text-sm text-[#686875]">No milestones added yet.</p>
              ) : (
                <ul className="divide-y divide-[#E6E6EF]">
                  {project.milestones.map((m) => (
                    <li key={m.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="font-medium">{m.title}</p>
                        {m.description ? (
                          <p className="text-xs text-[#686875]">{m.description}</p>
                        ) : null}
                      </div>
                      <span className="rounded-full bg-[#F5F5FA] px-2.5 py-0.5 text-xs font-medium">
                        {m.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}
