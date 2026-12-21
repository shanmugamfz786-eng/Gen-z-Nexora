"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ChangeEvent } from "react";

interface DocItem {
  id: string;
  name: string;
  category: string;
  mimeType: string;
  sizeBytes: number;
  status: string;
  createdAt: string;
}

export default function PortalDocumentsPage() {
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState("GENERAL");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/portal/documents");
      if (!res.ok) {
        setError("Unable to load documents.");
        return;
      }
      const data = (await res.json()) as { items: DocItem[] };
      setDocs(data.items);
    } catch {
      setError("Network error loading documents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setNotice(null);

    try {
      const intentRes = await fetch("/api/portal/documents/upload-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: file.name,
          category,
          mimeType: file.type || "application/octet-stream",
          sizeBytes: file.size,
        }),
      });
      const intentData = (await intentRes.json().catch(() => null)) as {
        document?: { id: string };
        uploadUrl?: string;
        error?: { message?: string };
      } | null;

      if (!intentRes.ok || !intentData?.document || !intentData.uploadUrl) {
        setError(intentData?.error?.message ?? "Upload intent rejected.");
        return;
      }

      const putRes = await fetch(intentData.uploadUrl, {
        method: "PUT",
        body: file,
      });
      if (!putRes.ok) {
        setError("File upload to private storage failed.");
        return;
      }

      const headerSlice = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      const headerBase64 = btoa(String.fromCharCode(...headerSlice));

      const completeRes = await fetch("/api/portal/documents/complete-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: intentData.document.id,
          headerBytesBase64: headerBase64,
        }),
      });
      if (!completeRes.ok) {
        const compErr = (await completeRes.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(compErr?.error?.message ?? "File verification failed.");
        return;
      }

      setNotice(`Uploaded and verified "${file.name}".`);
      await loadDocs();
    } catch {
      setError("Network error during upload.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDownload(documentId: string) {
    setError(null);
    const res = await fetch(`/api/portal/documents/${documentId}/download`);
    const data = (await res.json().catch(() => null)) as {
      downloadUrl?: string;
      error?: { message?: string };
    } | null;
    if (!res.ok || !data?.downloadUrl) {
      setError(data?.error?.message ?? "Download not permitted.");
      return;
    }
    window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="min-h-screen bg-[#F5F5FA] px-6 py-10 text-[#111116]">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Documents</h1>
          <Link
            href="/portal"
            className="rounded-lg border border-[#E6E6EF] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#F5F5FA]"
          >
            Back to Dashboard
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6E6EF] bg-white p-5">
          <div className="flex items-center gap-3">
            <label htmlFor="category" className="text-sm font-medium">
              Category
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-[#E6E6EF] px-3 py-1.5 text-sm"
            >
              <option value="GENERAL">General</option>
              <option value="REQUIREMENTS">Requirements</option>
              <option value="DELIVERABLE">Deliverable</option>
            </select>
          </div>
          <label className="cursor-pointer rounded-lg bg-[#4935E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#315BFF]">
            {uploading ? "Uploading..." : "Upload Document"}
            <input
              type="file"
              disabled={uploading}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {notice ? (
          <div className="rounded-lg border border-[#16845B]/30 bg-[#16845B]/10 px-4 py-3 text-sm text-[#16845B]">
            {notice}
          </div>
        ) : null}
        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-4 py-3 text-sm text-[#C03945]"
          >
            {error}
          </div>
        ) : null}

        <div className="rounded-2xl border border-[#E6E6EF] bg-white">
          {loading ? (
            <div className="p-8 text-center text-sm text-[#686875]">Loading documents...</div>
          ) : docs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#686875]">
              No documents uploaded yet.
            </div>
          ) : (
            <ul className="divide-y divide-[#E6E6EF]">
              {docs.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="font-medium">{doc.name}</p>
                    <p className="text-xs text-[#686875]">
                      {doc.category} · {(doc.sizeBytes / 1024).toFixed(1)} KB · {doc.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={doc.status !== "ACTIVE"}
                    onClick={() => handleDownload(doc.id)}
                    className="rounded-lg border border-[#E6E6EF] px-3 py-1.5 text-xs font-semibold hover:bg-[#F5F5FA] disabled:opacity-40"
                  >
                    Download
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
