"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Lock } from "lucide-react";
import { Suspense, useEffect, useState, type FormEvent } from "react";

interface VerifyResponse {
  invitation: {
    email: string;
    companyName: string;
    contactPerson: string;
    expiresAt: string;
  };
}

function AcceptInvitationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [loading, setLoading] = useState(true);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [details, setDetails] = useState<VerifyResponse["invitation"] | null>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!token) {
        setVerifyError("Invitation token is missing.");
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`/api/invitations/verify?token=${encodeURIComponent(token)}`);
        const data = (await res.json().catch(() => null)) as
          | (VerifyResponse & { error?: { message?: string } })
          | null;

        if (!res.ok || !data?.invitation) {
          if (active) setVerifyError(data?.error?.message ?? "Invitation link is invalid or expired.");
          return;
        }
        if (active) setDetails(data.invitation);
      } catch {
        if (active) setVerifyError("Unable to verify invitation. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (password !== confirmPassword) {
      setSubmitError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setSubmitError(data?.error?.message ?? "Could not activate your account.");
        return;
      }

      router.push("/portal/onboarding");
      router.refresh();
    } catch {
      setSubmitError("Network error while activating account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F5FA] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E6E6EF] bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <Image
            src="/brand/gen-z-neural-x-logo.webp"
            alt="Gen Z Neural-X"
            width={40}
            height={40}
            className="h-10 w-10 object-contain"
            priority
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4935E8]">
              Workspace Activation
            </p>
            <h1 className="text-xl font-semibold text-[#111116]">Accept Invitation</h1>
          </div>
        </div>

        {loading ? (
          <div className="py-6 text-center text-sm text-[#686875]">Verifying invitation...</div>
        ) : verifyError ? (
          <div
            role="alert"
            className="rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-4 py-3 text-sm text-[#C03945]"
          >
            {verifyError}
          </div>
        ) : details ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-lg border border-[#E6E6EF] bg-[#F5F5FA] p-4 text-sm">
              <p className="font-medium text-[#111116]">{details.companyName}</p>
              <p className="mt-1 text-xs text-[#686875]">
                Invited account: <span className="font-medium text-[#111116]">{details.email}</span>
              </p>
            </div>

            {submitError ? (
              <div
                role="alert"
                className="rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-4 py-3 text-sm text-[#C03945]"
              >
                {submitError}
              </div>
            ) : null}

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-[#111116]">
                Set Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 pr-10 text-sm focus:border-[#4935E8] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#686875] hover:text-[#111116]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[#686875]">
                Minimum 10 characters, including uppercase, lowercase, and a number.
              </p>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-[#111116]">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                required
                minLength={10}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 text-sm focus:border-[#4935E8] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#4935E8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#315BFF] disabled:opacity-60"
            >
              {submitting ? (
                <span>Activating...</span>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Activate Workspace</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2 text-sm text-[#686875]">
            <Lock className="h-4 w-4" />
            <span>Unable to load invitation.</span>
          </div>
        )}
      </div>
    </main>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F5F5FA] text-sm text-[#686875]">
          Loading invitation...
        </main>
      }
    >
      <AcceptInvitationContent />
    </Suspense>
  );
}
