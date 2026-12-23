import {
  ArrowLeft,
  Building2,
  FileSignature,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Receipt,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

interface AdminShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/clients", label: "Clients", icon: Building2 },
  { href: "/admin/employees", label: "Employees", icon: Users },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/contracts", label: "Contracts", icon: FileSignature },
  { href: "/admin/invoices", label: "Invoices", icon: Receipt },
];

export function AdminShell({ title, subtitle, children }: AdminShellProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  function handleLogout() {
    sessionStorage.removeItem("nexora_admin_session");
    navigate("/", { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#F5F5FA] text-[#111116] md:flex">
      <aside className="w-full border-b border-[#E6E6EF] bg-[#08080D] text-white md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <img
            src="/brand/gen-z-neural-x-logo.png"
            alt="Gen Z Neural-X"
            className="h-9 w-9 rounded-lg bg-white object-contain p-1"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8B7BFF]">
              Gen Z Neural-X
            </p>
            <p className="text-sm font-semibold text-white">Operations Admin</p>
          </div>
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex gap-2 overflow-x-auto p-4 md:flex-1 md:flex-col"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#4935E8] text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1">
        <header className="flex items-center justify-between gap-4 border-b border-[#E6E6EF] bg-white px-6 py-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E6EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#111116] hover:bg-[#F5F5FA]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
            <div>
              <h1 className="text-xl font-bold text-[#111116]">{title}</h1>
              {subtitle ? <p className="mt-1 text-sm text-[#686875]">{subtitle}</p> : null}
            </div>
          </div>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
