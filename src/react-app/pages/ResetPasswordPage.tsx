import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Reset Password | Nexora by Gen Z Neural-X";
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Reset token is missing. Please use the link from your email.");
      return;
    }
    if (password.length < 10) {
      setError("Password must be at least 10 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
      if (apiBase) {
        const res = await fetch(`${apiBase.replace(/\/$/, "")}/api/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, password }),
        });
        const data = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;

        if (!res.ok) {
          setError(data?.error?.message ?? "Unable to reset password.");
          return;
        }
      }

      setDone(true);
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
              Nexora Security
            </p>
            <h1 className="text-xl font-bold text-[#10143B]">Reset Password</h1>
          </div>
        </div>

        {done ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-[#16C784]/30 bg-[#16C784]/10 p-4 text-sm text-[#10143B]">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16C784]" />
              <p>Your password has been updated. You can now sign in with your new password.</p>
            </div>
            <Link
              to="/"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95"
            >
              <span>Go to Sign In</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#EF4444]"
              >
                {error}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-[#10143B]"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2.5 pr-10 text-sm text-[#10143B] focus:border-[#5425E8] focus:outline-none focus:ring-2 focus:ring-[#5425E8]/20"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525466] hover:text-[#10143B]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1.5 block text-sm font-medium text-[#10143B]"
              >
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                required
                minLength={10}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2.5 text-sm text-[#10143B] focus:border-[#5425E8] focus:outline-none focus:ring-2 focus:ring-[#5425E8]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              <span>{submitting ? "Updating..." : "Update Password"}</span>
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
