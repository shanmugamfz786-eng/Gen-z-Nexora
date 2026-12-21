"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, totpCode }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(data?.error?.message ?? "Invalid credentials or MFA code");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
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
              Gen Z Neural-X
            </p>
            <h1 className="text-xl font-semibold text-[#111116]">Master Admin Sign In</h1>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-4 py-3 text-sm text-[#C03945]"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#111116]">
              Admin Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 text-sm text-[#111116] focus:border-[#4935E8] focus:outline-none focus:ring-2 focus:ring-[#4935E8]/20"
              placeholder="admin@genzneuralx.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-[#111116]">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 pr-10 text-sm text-[#111116] focus:border-[#4935E8] focus:outline-none focus:ring-2 focus:ring-[#4935E8]/20"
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
          </div>

          <div>
            <label htmlFor="totpCode" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#111116]">
              <ShieldCheck className="h-4 w-4 text-[#4935E8]" />
              <span>Authenticator Code (MFA)</span>
            </label>
            <input
              id="totpCode"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
              className="w-full rounded-lg border border-[#E6E6EF] px-3.5 py-2.5 text-sm tracking-widest text-[#111116] focus:border-[#4935E8] focus:outline-none focus:ring-2 focus:ring-[#4935E8]/20"
              placeholder="000000"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#4935E8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#315BFF] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            <span>{submitting ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>
      </div>
    </main>
  );
}
