import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FolderLock, Layers, MessageSquare, ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5FA] text-[#111116]">
      <header className="border-b border-[#E6E6EF] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/gen-z-neural-x-logo.webp"
              alt="Gen Z Neural-X"
              width={36}
              height={36}
              className="h-9 w-9 object-contain"
              priority
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4935E8]">
                Gen Z Neural-X
              </p>
              <p className="text-sm font-semibold text-[#111116]">Client Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg border border-[#E6E6EF] px-3.5 py-2 text-sm font-medium text-[#111116] transition-colors hover:bg-[#F5F5FA]"
            >
              Client Sign In
            </Link>
            <Link
              href="/admin/login"
              className="rounded-lg bg-[#111116] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#08080D]"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-14">
        <div className="rounded-2xl border border-[#E6E6EF] bg-white p-8 shadow-sm md:p-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#4935E8]/20 bg-[#4935E8]/5 px-3 py-1 text-xs font-semibold text-[#4935E8]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Isolated Multi-Tenant Client Workspace</span>
          </div>

          <h1 className="mt-5 max-w-2xl text-3xl font-semibold tracking-tight text-[#111116] md:text-4xl">
            Dedicated project delivery, documents, and approvals in one secure portal.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#686875]">
            Sign in through your organization&apos;s assigned subdomain to track milestones,
            exchange confidential files, collaborate in real-time project chat, and approve
            deliverables.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-2 rounded-lg bg-[#4935E8] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#315BFF]"
            >
              <span>Company Admin Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E6E6EF] bg-white px-5 py-3 text-sm font-semibold text-[#111116] transition-colors hover:bg-[#F5F5FA]"
            >
              <span>Client Workspace Sign In</span>
            </Link>
          </div>

          <div className="mt-10 grid gap-4 border-t border-[#E6E6EF] pt-8 sm:grid-cols-3">
            <FeatureCard
              icon={<Layers className="h-4 w-4 text-[#4935E8]" />}
              title="Projects & Milestones"
              description="Real-time delivery progress, milestone timelines, and deliverable approvals."
            />
            <FeatureCard
              icon={<FolderLock className="h-4 w-4 text-[#4935E8]" />}
              title="Private Document Vault"
              description="Signature-verified uploads and short-lived authorized download links."
            />
            <FeatureCard
              icon={<MessageSquare className="h-4 w-4 text-[#4935E8]" />}
              title="Project-Wise Chat"
              description="Private Ably-powered project channels with full message persistence."
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-[#E6E6EF] bg-white px-6 py-4 text-center text-xs text-[#686875]">
        Gen Z Neural-X &middot; Secure Client Management Portal
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-[#E6E6EF] bg-[#F5F5FA] p-4">
      <div className="mb-2 flex items-center gap-2">
        {icon}
        <h2 className="text-sm font-semibold text-[#111116]">{title}</h2>
      </div>
      <p className="text-xs leading-relaxed text-[#686875]">{description}</p>
    </div>
  );
}
