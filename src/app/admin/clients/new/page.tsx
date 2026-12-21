"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

interface CreatedResult {
  tenant: {
    id: string;
    companyName: string;
    slug: string;
    email: string;
  };
  invitation: {
    id: string;
    deliveryStatus: string;
    deliveryError: string | null;
    expiresAt: string;
  };
}

export default function NewClientPage() {
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreatedResult | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName, contactPerson, email, phone }),
      });

      const data = (await response.json()) as CreatedResult & { error?: { message?: string } };
      if (!response.ok) {
        setError(data.error?.message ?? "Could not create client");
        return;
      }

      setResult(data);
      setCompanyName("");
      setContactPerson("");
      setEmail("");
      setPhone("");
    } catch {
      setError("Network error while creating client.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminShell
      title="Create Client"
      subtitle="Provision a new client workspace using the four required fields."
    >
      <div className="max-w-xl rounded-xl border border-[#E6E6EF] bg-white p-6">
        {result ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#16845B]/30 bg-[#16845B]/10 p-4 text-sm text-[#16845B]">
              <p className="font-semibold">Client workspace created: {result.tenant.companyName}</p>
              <p className="mt-1">
                Reserved subdomain slug: <code className="font-mono font-semibold">{result.tenant.slug}</code>
              </p>
              <p className="mt-1">
                Invitation delivery status: <strong>{result.invitation.deliveryStatus}</strong>
                {result.invitation.deliveryError ? ` (${result.invitation.deliveryError})` : ""}
              </p>
            </div>

            <div className="flex gap-3">
              <Link
                href="/admin/clients"
                className="rounded-lg bg-[#4935E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#315BFF]"
              >
                View Client List
              </Link>
              <button
                type="button"
                onClick={() => setResult(null)}
                className="rounded-lg border border-[#E6E6EF] px-4 py-2 text-sm font-medium hover:bg-[#F5F5FA]"
              >
                Create Another
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-4 py-3 text-sm text-[#C03945]"
              >
                {error}
              </div>
            ) : null}

            <div>
              <label htmlFor="companyName" className="mb-1.5 block text-sm font-medium">
                Client Company Name
              </label>
              <input
                id="companyName"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 text-sm focus:border-[#4935E8] focus:outline-none"
                placeholder="Acme Corporation"
              />
            </div>

            <div>
              <label htmlFor="contactPerson" className="mb-1.5 block text-sm font-medium">
                Contact Person
              </label>
              <input
                id="contactPerson"
                type="text"
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 text-sm focus:border-[#4935E8] focus:outline-none"
                placeholder="Jane Doe"
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 text-sm focus:border-[#4935E8] focus:outline-none"
                placeholder="jane@acme.com"
              />
            </div>

            <div>
              <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 text-sm focus:border-[#4935E8] focus:outline-none"
                placeholder="+1 555 010 2030"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#4935E8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#315BFF] disabled:opacity-60"
              >
                {submitting ? "Creating..." : "Create Client & Send Invitation"}
              </button>
              <Link
                href="/admin/clients"
                className="rounded-lg border border-[#E6E6EF] px-4 py-2.5 text-sm font-medium hover:bg-[#F5F5FA]"
              >
                Cancel
              </Link>
            </div>
          </form>
        )}
      </div>
    </AdminShell>
  );
}
