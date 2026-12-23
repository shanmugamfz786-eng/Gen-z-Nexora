import { Download, Eye, FileText, Trash2, Upload, X } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { AdminShell } from "../../components/AdminShell";
import {
  loadUploadedContractPdfs,
  saveUploadedContractPdfs,
  type ContractCategory,
  type UploadedContractPdf,
} from "../../store/contractsStore";

export function AdminContractsPage() {
  const [contracts, setContracts] = useState<UploadedContractPdf[]>(() =>
    loadUploadedContractPdfs(),
  );
  const [filter, setFilter] = useState<"ALL" | ContractCategory>("ALL");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ContractCategory>("CLIENT");
  const [partyName, setPartyName] = useState("");
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: number;
    dataUrl: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [viewingPdf, setViewingPdf] = useState<UploadedContractPdf | null>(null);

  useEffect(() => {
    document.title = "Contract PDF Upload | Nexora Admin";
  }, []);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF (.pdf) file.");
      setSelectedFile(null);
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setError("PDF file size must be 4 MB or smaller.");
      setSelectedFile(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSelectedFile({
          name: file.name,
          size: file.size,
          dataUrl: reader.result,
        });
      }
    };
    reader.onerror = () => {
      setError("Failed to read the selected PDF file.");
    };
    reader.readAsDataURL(file);
  }

  function handleUpload(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!selectedFile) {
      setError("Please choose a contract PDF file to upload.");
      return;
    }

    const newItem: UploadedContractPdf = {
      id: `pdf-${Date.now()}`,
      title: title.trim(),
      category,
      partyName: partyName.trim(),
      fileName: selectedFile.name,
      fileSizeBytes: selectedFile.size,
      pdfDataUrl: selectedFile.dataUrl,
      uploadedAt: new Date().toISOString(),
    };

    const next = [newItem, ...contracts];
    setContracts(next);
    saveUploadedContractPdfs(next);

    setMessage(`Uploaded "${newItem.fileName}" successfully.`);
    setTitle("");
    setPartyName("");
    setSelectedFile(null);
  }

  function handleDelete(item: UploadedContractPdf) {
    const ok = window.confirm(`Delete "${item.title}" (${item.fileName})?`);
    if (!ok) return;
    const next = contracts.filter((c) => c.id !== item.id);
    setContracts(next);
    saveUploadedContractPdfs(next);
  }

  const filtered = contracts.filter((c) => (filter === "ALL" ? true : c.category === filter));

  return (
    <AdminShell
      title="Contracts"
      subtitle="Upload, view, and download Client and Employee contract PDFs."
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Upload Contract PDF Card */}
        <section className="rounded-xl border border-[#E6E6EF] bg-white p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#111116]">
            <Upload className="h-5 w-5 text-[#4935E8]" />
            <span>Upload Contract PDF</span>
          </h2>

          <form onSubmit={handleUpload} className="mt-4 space-y-4">
            {error ? (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            ) : null}
            {message ? (
              <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
                {message}
              </div>
            ) : null}

            <div>
              <label htmlFor="ctrTitle" className="mb-1 block text-xs font-medium text-[#111116]">
                Contract Title
              </label>
              <input
                id="ctrTitle"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Acme Corp Service Agreement"
                className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ctrCategory"
                className="mb-1 block text-xs font-medium text-[#111116]"
              >
                Contract Type
              </label>
              <select
                id="ctrCategory"
                value={category}
                onChange={(e) => setCategory(e.target.value as ContractCategory)}
                className="w-full rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
              >
                <option value="CLIENT">Client Contract</option>
                <option value="EMPLOYEE">Employee Contract</option>
              </select>
            </div>

            <div>
              <label htmlFor="ctrParty" className="mb-1 block text-xs font-medium text-[#111116]">
                {category === "CLIENT" ? "Client Name / Company" : "Employee Name"}
              </label>
              <input
                id="ctrParty"
                type="text"
                required
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder={category === "CLIENT" ? "Acme Corp" : "Arjun Kumar"}
                className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ctrPdf" className="mb-1 block text-xs font-medium text-[#111116]">
                Contract PDF File (.pdf, max 4 MB)
              </label>
              <input
                id="ctrPdf"
                type="file"
                accept=".pdf,application/pdf"
                required
                onChange={handleFileChange}
                className="w-full rounded-lg border border-dashed border-[#4935E8]/40 bg-[#F7F6FF] px-3 py-3 text-xs text-[#111116] file:mr-3 file:rounded-lg file:border-0 file:bg-[#4935E8] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
              {selectedFile ? (
                <p className="mt-1.5 text-xs text-[#4935E8]">
                  Selected: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#4935E8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3A28CC]"
            >
              Upload Contract PDF
            </button>
          </form>
        </section>

        {/* Uploaded Contract PDFs List */}
        <section className="rounded-xl border border-[#E6E6EF] bg-white p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#111116]">
              Uploaded Contracts ({filtered.length})
            </h2>
            <div className="flex gap-1.5">
              {(["ALL", "CLIENT", "EMPLOYEE"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${filter === tab
                    ? "bg-[#4935E8] text-white"
                    : "bg-[#F7F6FF] text-[#525466] hover:text-[#111116]"
                    }`}
                >
                  {tab === "ALL" ? "All" : tab === "CLIENT" ? "Client" : "Employee"}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E6E6EF] py-12 text-center">
              <FileText className="mx-auto h-8 w-8 text-[#686875]" />
              <p className="mt-2 text-sm font-medium text-[#111116]">No contract PDFs uploaded</p>
              <p className="mt-1 text-xs text-[#686875]">
                Use the upload form to add a Client or Employee contract PDF.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E6EF]">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#ECE8FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#5425E8]">
                        {item.category}
                      </span>
                      <p className="font-semibold text-[#111116]">{item.title}</p>
                    </div>
                    <p className="mt-1 text-xs text-[#686875]">
                      {item.partyName} &middot; {item.fileName} (
                      {Math.round(item.fileSizeBytes / 1024)} KB) &middot;{" "}
                      {new Date(item.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewingPdf(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs font-medium hover:bg-[#F7F6FF]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View</span>
                    </button>
                    <a
                      href={item.pdfDataUrl}
                      download={item.fileName}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs font-medium hover:bg-[#F7F6FF]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Inline PDF Viewer Modal */}
      {viewingPdf ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6E6EF] bg-[#F7F6FF] px-5 py-3.5">
              <div>
                <p className="text-sm font-bold text-[#111116]">{viewingPdf.title}</p>
                <p className="text-xs text-[#686875]">
                  {viewingPdf.partyName} &middot; {viewingPdf.fileName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingPdf(null)}
                aria-label="Close PDF viewer"
                className="rounded-lg p-1.5 text-[#525466] hover:bg-white hover:text-[#111116]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <iframe
              src={viewingPdf.pdfDataUrl}
              title={viewingPdf.title}
              className="h-full w-full flex-1"
            />
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
