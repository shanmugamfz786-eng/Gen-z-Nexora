import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authenticateClient, authenticateEmployee } from "../store/nexoraStore";

export interface LoginPageProps {
  mode?: "client" | "employee";
}

function detectTenantSubdomain(hostname: string): string | null {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "lvh.me") {
    return null;
  }
  if (host.endsWith(".lvh.me")) {
    const sub = host.slice(0, -".lvh.me".length);
    return sub && !sub.includes(".") ? sub : null;
  }
  if (host === "portal.genzneuralx.com") {
    return null;
  }
  if (host.endsWith(".portal.genzneuralx.com")) {
    const sub = host.slice(0, -".portal.genzneuralx.com".length);
    return sub && !sub.includes(".") ? sub : null;
  }
  return null;
}

export function LoginPage({ mode = "client" }: LoginPageProps) {
  const navigate = useNavigate();
  const isEmployee = mode === "employee";
  const [tenantSlug, setTenantSlug] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    setTenantSlug(detectTenantSubdomain(window.location.hostname));
    document.title = isEmployee
      ? "Employee Login | Nexora by Gen Z Neural-X"
      : "Client Login | Nexora by Gen Z Neural-X";
  }, [isEmployee]);

  async function handleCredentialLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);

    if (!email.trim() || !password) {
      setAuthError("Please enter your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail === "dev@genzx.com" && password === "dev@2026") {
        sessionStorage.setItem(
          "nexora_admin_session",
          JSON.stringify({ email: normalizedEmail, role: "MASTER_ADMIN" }),
        );
        navigate("/admin");
        return;
      }

      if (isEmployee) {
        const employee = authenticateEmployee(email, password);
        if (!employee) {
          setAuthError(
            "Invalid credentials or employee account is not registered by Admin.",
          );
          return;
        }
        sessionStorage.setItem(
          "nexora_session",
          JSON.stringify({
            email: employee.email,
            role: "employee",
            workspaceSlug: employee.tenantSlug,
          }),
        );
        navigate("/portal");
        return;
      }

      const client = authenticateClient(email, password);
      if (!client) {
        setAuthError(
          "Invalid credentials or client is not registered by Admin.",
        );
        return;
      }

      sessionStorage.setItem(
        "nexora_session",
        JSON.stringify({
          email: client.email,
          role: "client",
          workspaceSlug: client.slug,
        }),
      );
      navigate("/portal");
    } catch {
      setAuthError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const badgeText = isEmployee ? "Employee Portal" : "Client Portal";
  const headingText = tenantSlug
    ? `Sign in to ${tenantSlug}`
    : isEmployee
      ? "Employee Sign In"
      : "Client Sign In";
  const subtitleText = isEmployee
    ? "Enter your team credentials to manage assigned client projects, deliverables, and chat."
    : "Enter your client credentials to access your project workspace, documents, and approvals.";

  return (
    <div className="relative grid min-h-screen bg-[#F7F6FF] text-[#10143B] lg:grid-cols-12">
      {/* Top-Left Back Button */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="fixed left-5 top-5 z-30 inline-flex items-center gap-1.5 rounded-xl border border-[#ECE8FF] bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#10143B] shadow-sm backdrop-blur hover:bg-[#F7F6FF]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back</span>
      </button>

      {/* Left Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#10143B] p-10 pt-20 text-white lg:col-span-6 lg:flex">
        <img
          src="/images/nexora-team.jpg"
          alt="Gen Z Neural-X collaboration"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#10143B]/95 via-[#10143B]/85 to-[#5425E8]/80"
        />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/brand/gen-z-neural-x-logo.png"
            alt="Gen Z Neural-X"
            className="h-10 w-10 rounded-xl bg-white object-contain p-1"
          />
          <div>
            <p className="text-base font-bold tracking-tight text-white">Nexora</p>
            <p className="text-xs text-[#ECE8FF]/80">by Gen Z Neural-X</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-5">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#ECE8FF]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {isEmployee ? "Employee Operations Workspace" : "Client & Team Workspace Portal"}
            </span>
          </p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-white">
            Connect. Collaborate. Grow.
          </h1>
          <p className="text-sm leading-relaxed text-white/80">
            Access your dedicated workspace to track project milestones, exchange confidential
            documents, collaborate in real-time chat, and approve deliverables.
          </p>
        </div>

        <p className="relative z-10 text-xs text-white/60">
          &copy; {new Date().getFullYear()} Gen Z Neural-X &middot; Authorized Access Only
        </p>
      </aside>

      {/* Right Sign-In Panel */}
      <main className="flex flex-col items-center justify-center px-6 py-16 lg:col-span-6">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img
              src="/brand/gen-z-neural-x-logo.png"
              alt="Gen Z Neural-X"
              className="h-10 w-10 object-contain"
            />
            <div>
              <p className="text-base font-bold text-[#10143B]">Nexora</p>
              <p className="text-xs text-[#525466]">by Gen Z Neural-X</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#ECE8FF] bg-white p-7 shadow-xl shadow-[#10143B]/8 sm:p-8">
            <span className="inline-flex items-center rounded-full bg-[#ECE8FF] px-3 py-1 text-xs font-semibold text-[#5425E8]">
              {badgeText}
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#10143B]">
              {headingText}
            </h2>
            <p className="mt-1 text-sm text-[#525466]">{subtitleText}</p>

            <form onSubmit={handleCredentialLogin} className="mt-6 space-y-4">
              {authError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#EF4444]"
                >
                  {authError}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-medium text-[#10143B]"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isEmployee ? "employee@genzneuralx.com" : "you@company.com"}
                  className="w-full rounded-xl border border-[#ECE8FF] px-3.5 py-2.5 text-sm text-[#10143B] focus:border-[#5425E8] focus:outline-none focus:ring-2 focus:ring-[#5425E8]/20"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-[#10143B]"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-[#5425E8] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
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
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                <span>{submitting ? "Signing in..." : "Sign In"}</span>
              </button>

              <div className="pt-1 text-center">
                {isEmployee ? (
                  <Link
                    to="/"
                    className="text-xs font-medium text-[#525466] hover:text-[#5425E8] hover:underline"
                  >
                    Are you a client? Sign in to Client Portal &rarr;
                  </Link>
                ) : (
                  <Link
                    to="/employee"
                    className="text-xs font-medium text-[#525466] hover:text-[#5425E8] hover:underline"
                  >
                    Are you an employee? Go to Employee Login &rarr;
                  </Link>
                )}
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
