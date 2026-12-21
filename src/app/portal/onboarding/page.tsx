"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface ProfileFormState {
  registeredName: string;
  address: string;
  website: string;
  industry: string;
  gstNumber: string;
  designation: string;
  alternateEmail: string;
  alternatePhone: string;
  serviceRequired: string;
  requirements: string;
  expectedBudget: string;
  expectedCompletionDate: string;
}

const INITIAL_FORM: ProfileFormState = {
  registeredName: "",
  address: "",
  website: "",
  industry: "",
  gstNumber: "",
  designation: "",
  alternateEmail: "",
  alternatePhone: "",
  serviceRequired: "",
  requirements: "",
  expectedBudget: "",
  expectedCompletionDate: "",
};

const STEPS = [
  "Company Details",
  "Contact Details",
  "Services & Requirements",
  "Review & Submit",
];

export default function ClientOnboardingPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ProfileFormState>(INITIAL_FORM);
  const [profileStatus, setProfileStatus] = useState<string>("NOT_STARTED");
  const [reviewNotes, setReviewNotes] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState<string>("Your Workspace");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const res = await fetch("/api/portal/profile");
        if (!res.ok) {
          setError("Please sign in to access your onboarding profile.");
          return;
        }
        const data = (await res.json()) as {
          tenant: { companyName: string };
          profile: Record<string, string | number | null>;
        };
        if (!active) return;

        setCompanyName(data.tenant.companyName);
        setProfileStatus(String(data.profile.profileStatus ?? "NOT_STARTED"));
        setReviewNotes((data.profile.reviewNotes as string | null) ?? null);
        setForm({
          registeredName: String(data.profile.registeredName ?? ""),
          address: String(data.profile.address ?? ""),
          website: String(data.profile.website ?? ""),
          industry: String(data.profile.industry ?? ""),
          gstNumber: String(data.profile.gstNumber ?? ""),
          designation: String(data.profile.designation ?? ""),
          alternateEmail: String(data.profile.alternateEmail ?? ""),
          alternatePhone: String(data.profile.alternatePhone ?? ""),
          serviceRequired: String(data.profile.serviceRequired ?? ""),
          requirements: String(data.profile.requirements ?? ""),
          expectedBudget:
            data.profile.expectedBudget !== null && data.profile.expectedBudget !== undefined
              ? String(data.profile.expectedBudget)
              : "",
          expectedCompletionDate: String(data.profile.expectedCompletionDate ?? ""),
        });
      } catch {
        if (active) setError("Network error loading onboarding profile.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  function updateField<K extends keyof ProfileFormState>(key: K, value: ProfileFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function buildPayload() {
    return {
      ...form,
      expectedBudget: form.expectedBudget ? Number(form.expectedBudget) : null,
      expectedCompletionDate: form.expectedCompletionDate || null,
    };
  }

  async function handleSaveDraft() {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/portal/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const data = (await res.json().catch(() => null)) as {
        profile?: { profileStatus: string };
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setError(data?.error?.message ?? "Failed to save draft.");
        return;
      }
      if (data?.profile) setProfileStatus(data.profile.profileStatus);
      setNotice("Draft saved. You can resume anytime.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitProfile() {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/portal/profile/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const data = (await res.json().catch(() => null)) as {
        profile?: { profileStatus: string };
        error?: { message?: string; details?: Array<{ path: string; message: string }> };
      } | null;
      if (!res.ok) {
        const details = data?.error?.details?.map((d) => d.message).join("; ");
        setError(details || data?.error?.message || "Please complete all required fields.");
        return;
      }
      if (data?.profile) setProfileStatus(data.profile.profileStatus);
      setNotice("Profile submitted for Gen Z Neural-X review.");
    } finally {
      setSaving(false);
    }
  }

  const isLocked = profileStatus === "APPROVED";

  return (
    <main className="min-h-screen bg-[#F5F5FA] px-4 py-10 text-[#111116]">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4935E8]">
              {companyName}
            </p>
            <h1 className="text-2xl font-semibold">Company Onboarding Profile</h1>
          </div>
          <Link
            href="/portal"
            className="rounded-lg border border-[#E6E6EF] bg-white px-3.5 py-2 text-sm font-medium hover:bg-[#F5F5FA]"
          >
            Back to Dashboard
          </Link>
        </div>

        {reviewNotes && profileStatus === "CHANGES_REQUESTED" ? (
          <div className="rounded-xl border border-[#B7791F]/40 bg-[#B7791F]/10 p-4 text-sm text-[#B7791F]">
            <strong>Changes requested by reviewer:</strong> {reviewNotes}
          </div>
        ) : null}

        {notice ? (
          <div className="rounded-xl border border-[#16845B]/30 bg-[#16845B]/10 p-4 text-sm text-[#16845B]">
            {notice}
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-[#C03945]/30 bg-[#C03945]/10 p-4 text-sm text-[#C03945]"
          >
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="h-64 animate-pulse rounded-2xl border border-[#E6E6EF] bg-white" />
        ) : (
          <div className="rounded-2xl border border-[#E6E6EF] bg-white p-6">
            <div className="mb-6 flex flex-wrap gap-2 border-b border-[#E6E6EF] pb-4">
              {STEPS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    step === idx
                      ? "bg-[#4935E8] text-white"
                      : "bg-[#F5F5FA] text-[#686875] hover:text-[#111116]"
                  }`}
                >
                  {idx + 1}. {label}
                </button>
              ))}
            </div>

            {step === 0 ? (
              <div className="space-y-4">
                <Field
                  id="registeredName"
                  label="Registered Company Name *"
                  value={form.registeredName}
                  disabled={isLocked}
                  onChange={(v) => updateField("registeredName", v)}
                />
                <Field
                  id="address"
                  label="Registered Address *"
                  value={form.address}
                  disabled={isLocked}
                  onChange={(v) => updateField("address", v)}
                  multiline
                />
                <Field
                  id="industry"
                  label="Business / Industry *"
                  value={form.industry}
                  disabled={isLocked}
                  onChange={(v) => updateField("industry", v)}
                />
                <Field
                  id="website"
                  label="Website (optional)"
                  value={form.website}
                  disabled={isLocked}
                  onChange={(v) => updateField("website", v)}
                />
                <Field
                  id="gstNumber"
                  label="GST Number (optional)"
                  value={form.gstNumber}
                  disabled={isLocked}
                  onChange={(v) => updateField("gstNumber", v)}
                />
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-4">
                <Field
                  id="designation"
                  label="Your Designation / Role *"
                  value={form.designation}
                  disabled={isLocked}
                  onChange={(v) => updateField("designation", v)}
                />
                <Field
                  id="alternateEmail"
                  label="Alternate Email (optional)"
                  type="email"
                  value={form.alternateEmail}
                  disabled={isLocked}
                  onChange={(v) => updateField("alternateEmail", v)}
                />
                <Field
                  id="alternatePhone"
                  label="Alternate Phone (optional)"
                  value={form.alternatePhone}
                  disabled={isLocked}
                  onChange={(v) => updateField("alternatePhone", v)}
                />
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-4">
                <Field
                  id="serviceRequired"
                  label="Service Required *"
                  value={form.serviceRequired}
                  disabled={isLocked}
                  onChange={(v) => updateField("serviceRequired", v)}
                />
                <Field
                  id="requirements"
                  label="Project Requirements *"
                  value={form.requirements}
                  disabled={isLocked}
                  onChange={(v) => updateField("requirements", v)}
                  multiline
                />
                <Field
                  id="expectedBudget"
                  label="Expected Budget (optional)"
                  type="number"
                  value={form.expectedBudget}
                  disabled={isLocked}
                  onChange={(v) => updateField("expectedBudget", v)}
                />
                <Field
                  id="expectedCompletionDate"
                  label="Expected Timeline / Target Date (optional)"
                  type="date"
                  value={form.expectedCompletionDate}
                  disabled={isLocked}
                  onChange={(v) => updateField("expectedCompletionDate", v)}
                />
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-3 text-sm">
                <p className="text-[#686875]">
                  Review your details below before submitting to Gen Z Neural-X.
                </p>
                <div className="rounded-lg border border-[#E6E6EF] bg-[#F5F5FA] p-4 space-y-1.5">
                  <p><strong>Registered Name:</strong> {form.registeredName || "—"}</p>
                  <p><strong>Address:</strong> {form.address || "—"}</p>
                  <p><strong>Industry:</strong> {form.industry || "—"}</p>
                  <p><strong>Designation:</strong> {form.designation || "—"}</p>
                  <p><strong>Service Required:</strong> {form.serviceRequired || "—"}</p>
                  <p><strong>Requirements:</strong> {form.requirements || "—"}</p>
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E6EF] pt-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="rounded-lg border border-[#E6E6EF] px-4 py-2 text-sm font-medium disabled:opacity-40"
                >
                  Previous
                </button>
                {step < STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                    className="rounded-lg border border-[#E6E6EF] px-4 py-2 text-sm font-medium hover:bg-[#F5F5FA]"
                  >
                    Next
                  </button>
                ) : null}
              </div>

              {!isLocked ? (
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveDraft}
                    className="rounded-lg border border-[#4935E8] px-4 py-2 text-sm font-semibold text-[#4935E8] hover:bg-[#4935E8]/5 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Draft"}
                  </button>
                  {step === STEPS.length - 1 ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSubmitProfile}
                      className="rounded-lg bg-[#4935E8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#315BFF] disabled:opacity-50"
                    >
                      {saving ? "Submitting..." : "Submit Profile"}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  disabled,
  multiline,
  type = "text",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  multiline?: boolean;
  type?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-[#111116]">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={3}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 text-sm focus:border-[#4935E8] focus:outline-none disabled:bg-[#F5F5FA]"
        />
      ) : (
        <input
          id={id}
          type={type}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 text-sm focus:border-[#4935E8] focus:outline-none disabled:bg-[#F5F5FA]"
        />
      )}
    </div>
  );
}
