import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AdminShell } from "../../store/../components/AdminShell";
import { addClientWorkspace, loadNexoraState } from "../../store/nexoraStore";

export function AdminNewClientPage() {
  const navigate = useNavigate();
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Add Client | Nexora Admin";
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const existing = loadNexoraState().clients.some(
      (c) => c.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (existing) {
      setError("A client with this email is already registered.");
      return;
    }

    if (password.length < 6) {
      setError("Client password must be at least 6 characters.");
      return;
    }

    addClientWorkspace({ companyName, contactPerson, email, phone, password });
    navigate("/admin/clients");
  }

  return (
    <AdminShell
      title="Add Client"
      subtitle="Register a client company and create their portal login credentials."
    >
      <div className="max-w-xl rounded-xl border border-[#E6E6EF] bg-white p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-3.5 py-2.5 text-xs text-[#C03945]">
              {error}
            </div>
          ) : null}

          <div>
            <label htmlFor="companyName" className="mb-1 block text-xs font-medium text-[#111116]">
              Company Name
            </label>
            <input
              id="companyName"
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme Corp"
              className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="clientName" className="mb-1 block text-xs font-medium text-[#111116]">
              Client Name
            </label>
            <input
              id="clientName"
              type="text"
              required
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Sarah Johnson"
              className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="clientEmail" className="mb-1 block text-xs font-medium text-[#111116]">
              Client Email
            </label>
            <input
              id="clientEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sarah@acme.com"
              className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="clientPhone" className="mb-1 block text-xs font-medium text-[#111116]">
              Client Mobile Number
            </label>
            <input
              id="clientPhone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="clientPassword"
              className="mb-1 block text-xs font-medium text-[#111116]"
            >
              Client Password
            </label>
            <div className="relative">
              <input
                id="clientPassword"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 pr-10 text-sm focus:border-[#4935E8] focus:outline-none"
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

          <button
            type="submit"
            className="w-full rounded-lg bg-[#4935E8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3A28CC]"
          >
            Create Client Account
          </button>
        </form>
      </div>
    </AdminShell>
  );
}
