import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@genzneuralx.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Operations Admin Sign In | Nexora by Gen Z Neural-X";
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter your admin email and password.");
      return;
    }

    sessionStorage.setItem(
      "nexora_admin_session",
      JSON.stringify({ email: email.trim().toLowerCase(), role: "MASTER_ADMIN" }),
    );
    navigate("/admin");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[#08080D] px-4 py-12 text-white">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="fixed left-5 top-5 z-30 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#11111A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back</span>
      </button>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#11111A] p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <img
            src="/brand/gen-z-neural-x-logo.png"
            alt="Gen Z Neural-X"
            className="h-10 w-10 rounded-xl bg-white object-contain p-1"
          />
          <div>
            <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#8B7BFF]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Gen Z Neural-X</span>
            </p>
            <h1 className="text-xl font-bold text-white">Operations Admin Sign In</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
            >
              {error}
            </div>
          ) : null}

          <div>
            <label htmlFor="adminEmail" className="mb-1.5 block text-sm font-medium text-white/85">
              Admin Email
            </label>
            <input
              id="adminEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-[#713CFF] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adminPassword"
              className="mb-1.5 block text-sm font-medium text-white/85"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="adminPassword"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 pr-10 text-sm text-white focus:border-[#713CFF] focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-4 py-3 text-sm font-semibold text-white hover:opacity-95"
          >
            <Lock className="h-4 w-4" />
            <span>Sign In to Admin Portal</span>
          </button>
        </form>
      </div>
    </main>
  );
}
