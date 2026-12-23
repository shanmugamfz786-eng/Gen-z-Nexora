import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Forgot Password | Nexora by Gen Z Neural-X";
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
      if (apiBase) {
        const res = await fetch(`${apiBase.replace(/\/$/, "")}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = (await res.json().catch(() => null)) as {
          message?: string;
          error?: { message?: string };
        } | null;

        if (!res.ok) {
          setError(data?.error?.message ?? "Unable to process request. Please try again.");
          return;
        }
        setSentMessage(
          data?.message ??
            "If an account exists with that email, a password reset link has been sent.",
        );
        return;
      }

      setSentMessage(
        "If an account exists with that email, a password reset link has been sent.",
      );
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[#F7F6FF] px-4 py-12 text-[#10143B]">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="fixed left-5 top-5 z-30 inline-flex items-center gap-1.5 rounded-xl border border-[#ECE8FF] bg-white px-3 py-1.5 text-xs font-semibold text-[#10143B] shadow-xs hover:bg-[#F7F6FF]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back</span>
      </button>
      <div className="w-full max-w-md rounded-2xl border border-[#ECE8FF] bg-white p-8 shadow-xl shadow-[#10143B]/8">
        <div className="mb-6 flex items-center gap-3">
          <img
            src="/brand/gen-z-neural-x-logo.png"
            alt="Gen Z Neural-X"
            className="h-10 w-10 object-contain"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5425E8]">
              Nexora Account Recovery
            </p>
            <h1 className="text-xl font-bold text-[#10143B]">Forgot Password</h1>
          </div>
        </div>

        {sentMessage ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-[#16C784]/30 bg-[#16C784]/10 p-4 text-sm text-[#10143B]">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16C784]" />
              <p>{sentMessage}</p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5425E8] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to sign in</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-[#525466]">
              Enter your registered email address and we&apos;ll send you a secure link to reset
              your password.
            </p>

            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#EF4444]"
              >
                {error}
              </div>
            ) : null}

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#10143B]">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2.5 text-sm text-[#10143B] focus:border-[#5425E8] focus:outline-none focus:ring-2 focus:ring-[#5425E8]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              <Mail className="h-4 w-4" />
              <span>{submitting ? "Sending..." : "Send Reset Link"}</span>
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525466] hover:text-[#10143B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to sign in</span>
            </Link>
          </form>
        )}
      </div>
    </main>
  );
}
