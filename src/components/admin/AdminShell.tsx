"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Building2, FolderKanban, LayoutDashboard, LogOut, PlusCircle } from "lucide-react";
import { useState } from "react";

interface AdminShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/clients", label: "Clients", icon: Building2 },
  { href: "/admin/clients/new", label: "New Client", icon: PlusCircle },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
];

export function AdminShell({ title, subtitle, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F5FA] text-[#111116] md:flex">
      <aside className="w-full border-b border-[#E6E6EF] bg-[#08080D] text-white md:flex md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <Image
            src="/brand/gen-z-neural-x-logo.webp"
            alt="Gen Z Neural-X"
            width={36}
            height={36}
            className="h-9 w-9 rounded-lg bg-white object-contain p-1"
            priority
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8B7BFF]">
              Gen Z Neural-X
            </p>
            <p className="text-sm font-semibold text-white">Operations Admin</p>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="flex gap-2 overflow-x-auto p-4 md:flex-1 md:flex-col">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#4935E8] text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      </aside>

      <div className="flex-1">
        <header className="border-b border-[#E6E6EF] bg-white px-6 py-5 md:px-8">
          <h1 className="text-2xl font-semibold tracking-tight text-[#111116]">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-[#686875]">{subtitle}</p> : null}
        </header>
        <main className="mx-auto max-w-6xl p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
