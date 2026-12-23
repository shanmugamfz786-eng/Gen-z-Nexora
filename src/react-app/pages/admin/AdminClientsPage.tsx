import { Eye, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminShell } from "../../components/AdminShell";
import { loadNexoraState, type ClientWorkspace } from "../../store/nexoraStore";

export function AdminClientsPage() {
  const [clients, setClients] = useState(() => loadNexoraState().clients);
  const [selectedClient, setSelectedClient] = useState<ClientWorkspace | null>(null);

  useEffect(() => {
    document.title = "Client Workspaces | Nexora Admin";
    setClients(loadNexoraState().clients);
  }, []);

  return (
    <AdminShell
      title="Client Workspaces"
      subtitle="All provisioned client portals, credentials, and submitted onboarding details."
    >
      <div className="rounded-xl border border-[#E6E6EF] bg-white p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#111116]">Clients ({clients.length})</h2>
          <Link
            to="/admin/clients/new"
            className="rounded-lg bg-[#4935E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3A28CC]"
          >
            + Create Client
          </Link>
        </div>

        <div className="divide-y divide-[#E6E6EF]">
          {clients.map((client) => (
            <div
              key={client.id}
              className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                {client.logoDataUrl ? (
                  <img
                    src={client.logoDataUrl}
                    alt={client.companyName}
                    className="h-10 w-10 rounded-lg border border-[#E6E6EF] object-contain p-0.5"
                  />
                ) : null}
                <div>
                  <p className="font-semibold text-[#111116]">{client.companyName}</p>
                  <p className="text-xs text-[#686875]">
                    {client.contactPerson} &middot; {client.email} &middot; {client.phone}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedClient(client)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6E6EF] px-3 py-1.5 text-xs font-semibold text-[#111116] hover:bg-[#F5F5FA]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>View Details</span>
                </button>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  {client.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Client Submitted Onboarding Details Modal */}
      {selectedClient ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6E6EF] pb-4">
              <div className="flex items-center gap-3">
                {selectedClient.logoDataUrl ? (
                  <img
                    src={selectedClient.logoDataUrl}
                    alt={selectedClient.companyName}
                    className="h-12 w-12 rounded-xl border border-[#E6E6EF] object-contain p-1"
                  />
                ) : null}
                <div>
                  <h3 className="text-lg font-bold text-[#111116]">
                    {selectedClient.companyName}
                  </h3>
                  <p className="text-xs text-[#686875]">
                    {selectedClient.contactPerson} &middot; {selectedClient.email} &middot;{" "}
                    {selectedClient.phone}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClient(null)}
                aria-label="Close details"
                className="rounded-lg p-1.5 text-[#686875] hover:bg-[#F5F5FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <Detail label="Business Address" value={selectedClient.address} />
              <Detail label="GST / Tax ID" value={selectedClient.gstNumber} />
              <Detail label="Website / Domain" value={selectedClient.website} />
              <Detail label="Brand Colors" value={selectedClient.brandColors} />
              <Detail label="Product Categories" value={selectedClient.productCategories} />
              <Detail label="Payment Gateway" value={selectedClient.paymentGateway} />
              <Detail label="Shipping Details" value={selectedClient.shippingDetails} />
              <Detail label="Social Links" value={selectedClient.socialLinks} />
              <Detail label="Domain Registrar" value={selectedClient.domainRegistrar} />
              <Detail label="Hosting Provider" value={selectedClient.hostingProvider} />
              <Detail label="Privacy Policy" value={selectedClient.privacyPolicy} />
              <Detail label="Refund Policy" value={selectedClient.refundPolicy} />
              <Detail label="Terms & Conditions" value={selectedClient.termsConditions} />
              <Detail label="Additional Notes" value={selectedClient.notes} />
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}

function Detail({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-lg bg-[#F5F5FA] p-3">
      <p className="font-semibold text-[#111116]">{label}</p>
      <p className="mt-0.5 text-[#686875]">{value?.trim() ? value : "Not submitted yet"}</p>
    </div>
  );
}
