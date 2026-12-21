"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

interface BrandingState {
  displayName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoUrl: string;
}

export default function AdminClientBrandingPage() {
  const params = useParams<{ tenantId: string }>();
  const tenantId = params.tenantId;

  const [form, setForm] = useState<BrandingState>({
    displayName: "",
    primaryColor: "#4935E8",
    secondaryColor: "#111116",
    accentColor: "#315BFF",
    logoUrl: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/admin/clients/${tenantId}/branding`);
        if (!res.ok) {
          setError("Unable to load tenant branding.");
          return;
        }
        const data = (await res.json()) as { branding: BrandingState };
        if (active && data.branding) {
          setForm({
            displayName: data.branding.displayName ?? "",
            primaryColor: data.branding.primaryColor ?? "#4935E8",
            secondaryColor: data.branding.secondaryColor ?? "#111116",
            accentColor: data.branding.accentColor ?? "#315BFF",
            logoUrl: data.branding.logoUrl ?? "",
          });
        }
      } catch {
        if (active) setError("Network error loading branding.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [tenantId]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/admin/clients/${tenantId}/branding`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setError(data?.error?.message ?? "Failed to update branding.");
        return;
      }
      setNotice("Tenant branding saved and validated.");
    } catch {
      setError("Network error saving branding.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Client Branding"
      subtitle="Configure display name, logo, and accessible brand colors for this workspace."
    >
      <div className="mb-4">
        <Link href="/admin/clients" className="text-sm font-medium text-[#4935E8] hover:underline">
          &larr; Back to Clients
        </Link>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-[#E6E6EF] bg-white" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-xl border border-[#E6E6EF] bg-white p-6"
          >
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

            <div>
              <label htmlFor="displayName" className="mb-1.5 block text-sm font-medium">
                Workspace Display Name
              </label>
              <input
                id="displayName"
                type="text"
                value={form.displayName}
                onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
                className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <ColorField
                id="primaryColor"
                label="Primary Color"
                value={form.primaryColor}
                onChange={(v) => setForm((f) => ({ ...f, primaryColor: v }))}
              />
              <ColorField
                id="secondaryColor"
                label="Secondary Color"
                value={form.secondaryColor}
                onChange={(v) => setForm((f) => ({ ...f, secondaryColor: v }))}
              />
              <ColorField
                id="accentColor"
                label="Accent Color"
                value={form.accentColor}
                onChange={(v) => setForm((f) => ({ ...f, accentColor: v }))}
              />
            </div>

            <div>
              <label htmlFor="logoUrl" className="mb-1.5 block text-sm font-medium">
                Verified Logo URL (PNG / JPEG / WebP)
              </label>
              <input
                id="logoUrl"
                type="url"
                value={form.logoUrl}
                onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
                placeholder="https://res.cloudinary.com/..."
                className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#4935E8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#315BFF] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Branding"}
            </button>
          </form>

          <div className="rounded-xl border border-[#E6E6EF] bg-white p-6">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#686875]">
              Workspace Preview
            </h2>
            <div className="rounded-xl border border-[#E6E6EF] bg-[#F5F5FA] p-5">
              <div className="flex items-center justify-between rounded-lg bg-white px-4 py-3 shadow-sm">
                <div className="flex items-center gap-3">
                  {form.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.logoUrl}
                      alt={form.displayName || "Client logo"}
                      className="h-9 max-w-[140px] object-contain"
                    />
                  ) : null}
                  <span className="font-semibold" style={{ color: form.secondaryColor }}>
                    {form.displayName || "Client Workspace"}
                  </span>
                </div>
                <span
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: form.primaryColor }}
                >
                  Primary CTA
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-[#111116]">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={/^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#4935E8"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-9 w-9 cursor-pointer rounded border border-[#E6E6EF] bg-white p-0.5"
        />
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={7}
          className="w-full rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 font-mono text-xs focus:border-[#4935E8] focus:outline-none"
        />
      </div>
    </div>
  );
}
