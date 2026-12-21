import Image from "next/image";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5FA] px-6 py-12">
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
            <h1 className="text-xl font-semibold text-[#111116]">Client Portal</h1>
          </div>
        </div>

        <p className="mb-6 text-sm leading-relaxed text-[#686875]">
          Access your dedicated workspace through your assigned subdomain or sign in to the
          company operations portal.
        </p>

        <div className="rounded-lg border border-[#E6E6EF] bg-[#F5F5FA] px-4 py-3 text-xs text-[#686875]">
          Phase 1 Foundation active — server-side tenant resolution and session authentication
          enabled.
        </div>
      </div>
    </main>
  );
}
