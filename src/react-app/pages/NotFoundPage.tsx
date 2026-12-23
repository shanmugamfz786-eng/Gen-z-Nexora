import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

export function NotFoundPage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "404 Page Not Found | Nexora";
  }, []);

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[#F7F6FF] px-6 text-center text-[#10143B]">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="fixed left-5 top-5 z-30 inline-flex items-center gap-1.5 rounded-xl border border-[#ECE8FF] bg-white px-3 py-1.5 text-xs font-semibold text-[#10143B] shadow-xs hover:bg-[#F7F6FF]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back</span>
      </button>

      <div className="max-w-md rounded-2xl border border-[#ECE8FF] bg-white p-8 shadow-xl shadow-[#10143B]/8">
        <p className="text-5xl font-extrabold text-[#5425E8]">404</p>
        <h1 className="mt-3 text-xl font-bold text-[#10143B]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#525466]">
          The page you are looking for does not exist or could not be found.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#5425E8] to-[#713CFF] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-95"
        >
          Go to Home
        </Link>
      </div>
    </main>
  );
}
