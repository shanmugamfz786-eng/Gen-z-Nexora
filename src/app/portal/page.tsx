"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";

interface PortalProfileResponse {
  tenant: {
    id: string;
    slug: string;
    companyName: string;
  };
  profile: {
    profileStatus: string;
    reviewNotes: string | null;
  };
}

interface PortalBrandingResponse {
  branding: {
    displayName: string;
    logoUrl: string | null;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    onPrimaryColor: string;
  };
  cssVariables: Record<string, string>;
}

export default function ClientPortalDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<PortalProfileResponse | null>(null);
  const [branding, setBranding] = useState<PortalBrandingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [profileRes, brandingRes] = await Promise.all([
          fetch("/api/portal/profile"),
          fetch("/api/portal/branding"),
        ]);

        if (profileRes.status === 401 || profileRes.status === 403 || profileRes.status === 404) {
          setError("Please sign in to access your workspace.");
          return;
        }
        if (!profileRes.ok) {
          setError("Unable to load workspace.");
          return;
        }
        const profileJson = (await profileRes.json()) as PortalProfileResponse;
        const brandingJson = brandingRes.ok
          ? ((await brandingRes.json()) as PortalBrandingResponse)
          : null;

        if (active) {
          setData(profileJson);
          setBranding(brandingJson);
        }
      } catch {
        if (active) setError("Network error loading workspace.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const themeStyle = (branding?.cssVariables ?? {}) as CSSProperties;

  return (
    <main
      style={themeStyle}
      className="min-h-screen bg-[#F5F5FA] px-6 py-10 text-[#111116]"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {loading ? (
          <div className="h-40 animate-pulse rounded-2xl border border-[#E6E6EF] bg-white" />
        ) : error ? (
          <div className="rounded-2xl border border-[#C03945]/30 bg-white p-6">
            <p className="text-sm font-medium text-[#C03945]">{error}</p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded-lg bg-[#4935E8] px-4 py-2 text-sm font-semibold text-white"
            >
              Sign In
            </Link>
          </div>
        ) : data ? (
          <>
            <header className="flex items-center justify-between rounded-2xl border border-[#E6E6EF] bg-white px-6 py-5">
              <div className="flex items-center gap-3">
                {branding?.branding.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={branding.branding.logoUrl}
                    alt={branding.branding.displayName}
                    className="h-10 max-w-[160px] object-contain"
                  />
                ) : null}
                <div>
                  <p
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--tenant-accent, #315BFF)" }}
                  >
                    Client Portal
                  </p>
                  <h1
                    className="text-2xl font-semibold"
                    style={{ color: "var(--tenant-secondary, #111116)" }}
                  >
                    {branding?.branding.displayName ?? data.tenant.companyName}
                  </h1>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-[#E6E6EF] px-3.5 py-2 text-sm font-medium hover:bg-[#F5F5FA]"
              >
                Sign out
              </button>
            </header>

            <section className="rounded-2xl border border-[#E6E6EF] bg-white p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold">Company Onboarding Profile</h2>
                  <p className="mt-1 text-sm text-[#686875]">
                    Current status: <strong>{data.profile.profileStatus}</strong>
                  </p>
                  {data.profile.reviewNotes ? (
                    <p className="mt-2 rounded-lg bg-[#B7791F]/10 px-3 py-2 text-sm text-[#B7791F]">
                      Reviewer note: {data.profile.reviewNotes}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/portal/projects"
                    className="inline-flex items-center justify-center rounded-lg border border-[#E6E6EF] px-4 py-2.5 text-sm font-semibold hover:bg-[#F5F5FA]"
                  >
                    View Projects
                  </Link>
                  <Link
                    href="/portal/documents"
                    className="inline-flex items-center justify-center rounded-lg border border-[#E6E6EF] px-4 py-2.5 text-sm font-semibold hover:bg-[#F5F5FA]"
                  >
                    Documents
                  </Link>
                  <Link
                    href="/portal/approvals"
                    className="inline-flex items-center justify-center rounded-lg border border-[#E6E6EF] px-4 py-2.5 text-sm font-semibold hover:bg-[#F5F5FA]"
                  >
                    Approvals
                  </Link>
                  <Link
                    href="/portal/invoices"
                    className="inline-flex items-center justify-center rounded-lg border border-[#E6E6EF] px-4 py-2.5 text-sm font-semibold hover:bg-[#F5F5FA]"
                  >
                    Invoices
                  </Link>
                  <Link
                    href="/portal/onboarding"
                    style={{
                      backgroundColor: "var(--tenant-primary, #4935E8)",
                      color: "var(--tenant-on-primary, #FFFFFF)",
                    }}
                    className="inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
                  >
                    {data.profile.profileStatus === "APPROVED"
                      ? "View Profile"
                      : "Complete / Update Profile"}
                  </Link>
                </div>
              </div>
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}
