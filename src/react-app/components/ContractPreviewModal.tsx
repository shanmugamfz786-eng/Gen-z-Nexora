import { History, Printer, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import type { ManagedContract } from "../store/contractsStore";

interface ContractPreviewModalProps {
  contract: ManagedContract;
  initialTab?: "preview" | "versions";
  onClose: () => void;
}

export function ContractPreviewModal({
  contract,
  initialTab = "preview",
  onClose,
}: ContractPreviewModalProps) {
  const [tab, setTab] = useState<"preview" | "versions">(initialTab);
  const c = contract.clientData;
  const e = contract.employeeData;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:static print:bg-white print:p-0">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl print:max-h-none print:shadow-none">
        {/* Modal Toolbar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E6EF] bg-[#F7F6FF] px-6 py-4 print:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("preview")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === "preview"
                  ? "bg-[#4935E8] text-white"
                  : "bg-white text-[#111116] hover:bg-[#ECE8FF]"
              }`}
            >
              A4 Document Preview
            </button>
            <button
              type="button"
              onClick={() => setTab("versions")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === "versions"
                  ? "bg-[#4935E8] text-white"
                  : "bg-white text-[#111116] hover:bg-[#ECE8FF]"
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Version History ({contract.versions.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#10143B] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-lg p-1.5 text-[#525466] hover:bg-white hover:text-[#111116]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-6 sm:p-10 print:overflow-visible print:p-0">
          {tab === "versions" ? (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#111116]">
                Immutable Contract Version History
              </h3>
              <div className="divide-y divide-[#E6E6EF] rounded-xl border border-[#E6E6EF]">
                {contract.versions.map((v) => (
                  <div key={v.versionNumber} className="space-y-1.5 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#4935E8]">
                        Version {v.versionNumber} &middot; {v.status}
                      </span>
                      <span className="text-[#686875]">
                        {new Date(v.createdAt).toLocaleString()} by {v.createdBy}
                      </span>
                    </div>
                    <p className="text-[#111116]">{v.changeDescription}</p>
                    <p className="font-mono text-[11px] text-[#686875]">
                      SHA-256: {v.contentHash}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Professional A4 Corporate Document Layout */
            <article className="mx-auto max-w-[760px] space-y-6 text-sm leading-relaxed text-[#111116]">
              <header className="flex items-start justify-between border-b-2 border-[#10143B] pb-5">
                <div className="flex items-center gap-3">
                  <img
                    src="/brand/gen-z-neural-x-logo.png"
                    alt="Gen Z Neural-X"
                    className="h-12 w-12 object-contain"
                  />
                  <div>
                    <p className="text-base font-bold text-[#10143B]">
                      {c?.companyLegalName ?? "Gen Z Neural-X Technologies Pvt. Ltd."}
                    </p>
                    <p className="text-xs text-[#525466]">
                      Nexora &middot; Connect. Collaborate. Grow.
                    </p>
                    <p className="text-xs text-[#525466]">
                      {c?.companyAddress ?? "Chennai, Tamil Nadu, India"}
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="font-bold text-[#4935E8]">{contract.agreementNumber}</p>
                  <p className="text-[#525466]">
                    Category:{" "}
                    {contract.category === "CLIENT"
                      ? "Client Service Agreement"
                      : "Employee Employment Agreement"}
                  </p>
                  <p className="text-[#525466]">
                    Date: {c?.agreementDate ?? e?.agreementDate ?? contract.createdAt.slice(0, 10)}
                  </p>
                  <p className="font-semibold text-[#111116]">Status: {contract.status}</p>
                </div>
              </header>

              <h1 className="text-center text-xl font-bold uppercase tracking-wide text-[#10143B]">
                {contract.title}
              </h1>

              {contract.category === "CLIENT" && c ? (
                <div className="space-y-5">
                  <section>
                    <h2 className="font-bold text-[#10143B]">1. Parties &amp; Agreement Details</h2>
                    <p className="mt-1 text-xs text-[#525466]">
                      This Service Agreement is entered into between{" "}
                      <strong>{c.companyLegalName}</strong> (Brand: {c.companyBrandName},
                      represented by {c.companyRepresentative}) and{" "}
                      <strong>{c.clientLegalName}</strong> (Contact: {c.clientContactPerson},{" "}
                      {c.clientEmail}, {c.clientPhone}, {c.clientAddress}).
                    </p>
                  </section>

                  <section>
                    <h2 className="font-bold text-[#10143B]">2. Project Overview &amp; Tech Stack</h2>
                    <p className="mt-1 text-xs text-[#525466]">
                      <strong>Project:</strong> {c.projectName} ({c.projectCategory}) &middot;{" "}
                      <strong>Duration:</strong> {c.estimatedDuration} ({c.startDate} to{" "}
                      {c.finalDeliveryDate})
                    </p>
                    <p className="mt-1 text-xs text-[#525466]">{c.projectDescription}</p>
                    <p className="mt-1 text-xs text-[#525466]">
                      <strong>Stack:</strong> Frontend: {c.techFrontend} | Backend: {c.techBackend} |
                      DB: {c.techDatabase} | Hosting: {c.techHosting}
                    </p>
                  </section>

                  <section>
                    <h2 className="font-bold text-[#10143B]">3. Scope of Work</h2>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-[#525466]">
                      {c.scopeItems.map((item) => (
                        <li key={item.id}>
                          <strong>{item.moduleName}</strong> ({item.included ? "Included" : "Excluded"}
                          , {item.estimatedCompletion}): {item.description} — Deliverables:{" "}
                          {item.deliverables}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-[#525466]">
                      <strong>Out of Scope:</strong> {c.outOfScope}
                    </p>
                  </section>

                  <section>
                    <h2 className="font-bold text-[#10143B]">
                      4. Project Cost &amp; Payment Milestones
                    </h2>
                    <p className="mt-1 text-xs text-[#525466]">
                      Base Cost: {c.currency} {c.totalCost.toLocaleString()} | Tax: {c.taxPercent}%
                      | Discount: {c.currency} {c.discount.toLocaleString()} |{" "}
                      <strong>
                        Final Payable: {c.currency} {c.finalPayable.toLocaleString()}
                      </strong>
                    </p>
                    <table className="mt-2 w-full border-collapse border border-[#E6E6EF] text-xs">
                      <thead>
                        <tr className="bg-[#F7F6FF] text-left">
                          <th className="border border-[#E6E6EF] px-2.5 py-1.5">Milestone</th>
                          <th className="border border-[#E6E6EF] px-2.5 py-1.5">%</th>
                          <th className="border border-[#E6E6EF] px-2.5 py-1.5">Amount</th>
                          <th className="border border-[#E6E6EF] px-2.5 py-1.5">Due Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {c.milestones.map((m) => (
                          <tr key={m.id}>
                            <td className="border border-[#E6E6EF] px-2.5 py-1.5">
                              {m.name} — {m.description}
                            </td>
                            <td className="border border-[#E6E6EF] px-2.5 py-1.5">
                              {m.percentage}%
                            </td>
                            <td className="border border-[#E6E6EF] px-2.5 py-1.5">
                              {c.currency} {m.amount.toLocaleString()}
                            </td>
                            <td className="border border-[#E6E6EF] px-2.5 py-1.5">{m.dueDate}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>

                  <section className="space-y-1 text-xs text-[#525466]">
                    <h2 className="text-sm font-bold text-[#10143B]">
                      5. Revisions, Ownership, Support &amp; Legal Terms
                    </h2>
                    <p>
                      <strong>Revisions:</strong> {c.includedRevisions} included rounds (
                      {c.additionalRevisionCharge} thereafter).
                    </p>
                    <p>
                      <strong>IP &amp; Ownership:</strong> {c.sourceCodeOwnership}{" "}
                      {c.ipTransferConditions}
                    </p>
                    <p>
                      <strong>Support &amp; Warranty:</strong> {c.freeSupportPeriod} support,{" "}
                      {c.warrantyPeriod}.
                    </p>
                    <p>
                      <strong>Governing Law:</strong> {c.applicableLaw} ({c.jurisdiction}) |
                      Notice: {c.noticePeriod}.
                    </p>
                  </section>
                </div>
              ) : e ? (
                <div className="space-y-5">
                  <section>
                    <h2 className="font-bold text-[#10143B]">1. Employee &amp; Appointment Details</h2>
                    <p className="mt-1 text-xs text-[#525466]">
                      Employee: <strong>{e.employeeFullName}</strong> ({e.employeeCode}) &middot;{" "}
                      {e.email} &middot; {e.phone} &middot; {e.address}
                    </p>
                    <p className="mt-1 text-xs text-[#525466]">
                      Designation: <strong>{e.designation}</strong> ({e.department}) &middot; Type:{" "}
                      {e.employmentType} ({e.workArrangement} at {e.workLocation}) &middot; Joining
                      Date: {e.joiningDate} &middot; Reporting Manager: {e.reportingManager}
                    </p>
                  </section>

                  <section>
                    <h2 className="font-bold text-[#10143B]">2. Job Responsibilities</h2>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-[#525466]">
                      {e.responsibilities.map((r) => (
                        <li key={r.id}>
                          <strong>{r.title}</strong> ({r.department}): {r.description} —
                          Deliverables: {r.deliverables}
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section>
                    <h2 className="font-bold text-[#10143B]">
                      3. Compensation, Schedule, Probation &amp; Leave
                    </h2>
                    <p className="mt-1 text-xs text-[#525466]">
                      <strong>Salary:</strong> {e.salaryType} — Monthly INR{" "}
                      {e.monthlySalary.toLocaleString()} (Annual CTC: INR{" "}
                      {e.annualCtc.toLocaleString()}), paid on {e.salaryPaymentDate}.{" "}
                      {e.applicableDeductions}
                    </p>
                    <p className="mt-1 text-xs text-[#525466]">
                      <strong>Schedule:</strong> {e.workingDays}, {e.startTime} to {e.endTime} (
                      {e.breakDuration} break; Weekly Off: {e.weeklyHolidays}).
                    </p>
                    <p className="mt-1 text-xs text-[#525466]">
                      <strong>Probation:</strong>{" "}
                      {e.probationApplicable
                        ? `${e.probationDuration} starting ${e.probationStartDate}`
                        : "Not Applicable"}{" "}
                      &middot; <strong>Leave:</strong> Casual {e.casualLeave}, Sick {e.sickLeave},
                      Earned {e.earnedLeave}.
                    </p>
                  </section>

                  <section className="space-y-1 text-xs text-[#525466]">
                    <h2 className="text-sm font-bold text-[#10143B]">
                      4. Confidentiality, IP, Assets &amp; Termination
                    </h2>
                    <p>
                      <strong>Confidentiality:</strong> {e.confidentialityClause}
                    </p>
                    <p>
                      <strong>Intellectual Property:</strong> {e.ipAssignmentClause}
                    </p>
                    <p>
                      <strong>Company Assets:</strong> {e.companyAssets} ({e.assetReturnProcess})
                    </p>
                    <p>
                      <strong>Notice &amp; Law:</strong> {e.noticePeriod} notice period &middot;{" "}
                      {e.applicableLaw}.
                    </p>
                  </section>
                </div>
              ) : null}

              {/* Signatures & Non-Legal-eSign Disclaimer */}
              <footer className="border-t border-[#E6E6EF] pt-6">
                <div className="grid gap-8 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold text-[#10143B]">
                      For Gen Z Neural-X Technologies Pvt. Ltd.
                    </p>
                    <div className="mt-8 border-b border-[#10143B]" />
                    <p className="mt-1 text-xs text-[#525466]">
                      Authorized Signatory &middot; Date:{" "}
                      {c?.signingDate ?? e?.signingDate ?? "________"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#10143B]">
                      {contract.category === "CLIENT"
                        ? `For ${c?.clientLegalName ?? "Client"}`
                        : `Employee: ${e?.employeeFullName ?? "Employee"}`}
                    </p>
                    <div className="mt-8 border-b border-[#10143B]" />
                    <p className="mt-1 text-xs text-[#525466]">
                      Signature &middot; Place: {c?.signingPlace ?? e?.signingPlace ?? "________"}
                    </p>
                  </div>
                </div>
                <p className="mt-5 flex items-center gap-1.5 text-[11px] text-[#686875]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#4935E8]" />
                  <span>
                    Document generated by Nexora. A generated PDF preview does not constitute a
                    legally verified electronic signature until executed through a verified signing
                    process.
                  </span>
                </p>
              </footer>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
