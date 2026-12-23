import { Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  createDefaultClientData,
  createDefaultEmployeeData,
  type ClientAgreementData,
  type ContractCategory,
  type ContractTemplate,
  type EmployeeAgreementData,
  type ManagedContract,
} from "../store/contractsStore";
import { loadNexoraState } from "../store/nexoraStore";

interface ContractBuilderModalProps {
  initialCategory: ContractCategory;
  editingContract?: ManagedContract | null;
  templates: ContractTemplate[];
  onSave: (payload: {
    category: ContractCategory;
    title: string;
    templateName: string;
    expiryDate?: string;
    clientData?: ClientAgreementData;
    employeeData?: EmployeeAgreementData;
  }) => void;
  onClose: () => void;
}

export function ContractBuilderModal({
  initialCategory,
  editingContract,
  templates,
  onSave,
  onClose,
}: ContractBuilderModalProps) {
  const nexoraState = loadNexoraState();
  const [category, setCategory] = useState<ContractCategory>(
    editingContract?.category ?? initialCategory,
  );
  const [title, setTitle] = useState(
    editingContract?.title ??
      (initialCategory === "CLIENT"
        ? "Client Service Agreement — Acme Corp"
        : "Full-Time Employment Agreement — Arjun Kumar"),
  );
  const [templateName, setTemplateName] = useState(
    editingContract?.templateName ??
      templates.find((t) => t.category === initialCategory && !t.archived)?.name ??
      "",
  );
  const [expiryDate, setExpiryDate] = useState(editingContract?.expiryDate ?? "");
  const [section, setSection] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [clientData, setClientData] = useState<ClientAgreementData>(
    editingContract?.clientData ?? createDefaultClientData(),
  );
  const [employeeData, setEmployeeData] = useState<EmployeeAgreementData>(
    editingContract?.employeeData ?? createDefaultEmployeeData(),
  );

  const categoryTemplates = templates.filter((t) => t.category === category && !t.archived);

  function applyTemplate(name: string) {
    setTemplateName(name);
    const tpl = categoryTemplates.find((t) => t.name === name);
    if (!tpl) return;
    if (category === "CLIENT" && tpl.defaultScope) {
      setClientData((prev) => ({
        ...prev,
        scopeItems: tpl.defaultScope!.map((mod, idx) => ({
          id: `sc-${Date.now()}-${idx}`,
          moduleName: mod,
          description: `${mod} implementation and QA`,
          deliverables: `${mod} module`,
          included: true,
          estimatedCompletion: `Week ${idx + 1}`,
        })),
      }));
    } else if (category === "EMPLOYEE" && tpl.defaultResponsibilities) {
      setEmployeeData((prev) => ({
        ...prev,
        responsibilities: tpl.defaultResponsibilities!.map((r, idx) => ({
          id: `resp-${Date.now()}-${idx}`,
          title: r,
          description: `Execute ${r.toLowerCase()} tasks`,
          department: prev.department,
          deliverables: "Sprint deliverables",
        })),
      }));
    }
  }

  function recalculateClientFinancials(next: ClientAgreementData): ClientAgreementData {
    const taxable = Math.max(0, next.totalCost - next.discount);
    const finalPayable = Math.round(taxable + (taxable * next.taxPercent) / 100);
    const milestones = next.milestones.map((m) => ({
      ...m,
      amount: Math.round((finalPayable * m.percentage) / 100),
    }));
    return { ...next, finalPayable, milestones };
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Contract title is required.");
      return;
    }

    if (category === "CLIENT") {
      const totalPct = clientData.milestones.reduce((sum, m) => sum + Number(m.percentage || 0), 0);
      if (totalPct > 100) {
        setError(`Total payment milestone percentage is ${totalPct}%. It cannot exceed 100%.`);
        return;
      }
      onSave({ category, title, templateName, expiryDate, clientData });
    } else {
      onSave({ category, title, templateName, expiryDate, employeeData });
    }
  }

  const clientSections = [
    "A. Agreement & Parties",
    "B. Project Info",
    "C. Scope of Work",
    "D. Tech Stack & Timeline",
    "E. Cost & Milestones",
    "F. Legal & Signatures",
  ];
  const employeeSections = [
    "A. Employee Info",
    "B. Employment Details",
    "C. Responsibilities",
    "D. Salary & Schedule",
    "E. Probation & Leave",
    "F. IP, Assets & Legal",
  ];
  const sectionLabels = category === "CLIENT" ? clientSections : employeeSections;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6E6EF] bg-[#F7F6FF] px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#10143B]">
              {editingContract ? `Edit Draft — ${editingContract.agreementNumber}` : "Create New Contract"}
            </h2>
            <p className="text-xs text-[#525466]">
              Choose agreement category, apply a template, and configure all contract sections.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close builder"
            className="rounded-lg p-1.5 text-[#525466] hover:bg-white hover:text-[#111116]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {error ? (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            ) : null}

            {/* Category + Title + Template */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#111116]">
                  Contract Category
                </label>
                <select
                  disabled={Boolean(editingContract)}
                  value={category}
                  onChange={(e) => {
                    const nextCat = e.target.value as ContractCategory;
                    setCategory(nextCat);
                    setSection(0);
                  }}
                  className="w-full rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm"
                >
                  <option value="CLIENT">Client Service Agreement</option>
                  <option value="EMPLOYEE">Employee Employment Agreement</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#111116]">
                  Agreement Template
                </label>
                <select
                  value={templateName}
                  onChange={(e) => applyTemplate(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm"
                >
                  {categoryTemplates.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#111116]">
                  Expiry / End Date (Optional)
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#111116]">
                Contract Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
              />
            </div>

            {/* Section Pills */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#E6E6EF] pb-3">
              {sectionLabels.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSection(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    section === idx
                      ? "bg-[#4935E8] text-white"
                      : "bg-[#F7F6FF] text-[#525466] hover:text-[#111116]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* CLIENT SECTIONS */}
            {category === "CLIENT" ? (
              <div className="space-y-4">
                {section === 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Company Legal Name"
                      value={clientData.companyLegalName}
                      onChange={(v) => setClientData({ ...clientData, companyLegalName: v })}
                    />
                    <Field
                      label="Company Brand Name"
                      value={clientData.companyBrandName}
                      onChange={(v) => setClientData({ ...clientData, companyBrandName: v })}
                    />
                    <Field
                      label="Company Representative"
                      value={clientData.companyRepresentative}
                      onChange={(v) => setClientData({ ...clientData, companyRepresentative: v })}
                    />
                    <Field
                      label="Agreement Date"
                      type="date"
                      value={clientData.agreementDate}
                      onChange={(v) => setClientData({ ...clientData, agreementDate: v })}
                    />
                    <Field
                      label="Client Legal / Business Name"
                      value={clientData.clientLegalName}
                      onChange={(v) => setClientData({ ...clientData, clientLegalName: v })}
                    />
                    <Field
                      label="Client Contact Person"
                      value={clientData.clientContactPerson}
                      onChange={(v) => setClientData({ ...clientData, clientContactPerson: v })}
                    />
                    <Field
                      label="Client Email"
                      value={clientData.clientEmail}
                      onChange={(v) => setClientData({ ...clientData, clientEmail: v })}
                    />
                    <Field
                      label="Client Phone"
                      value={clientData.clientPhone}
                      onChange={(v) => setClientData({ ...clientData, clientPhone: v })}
                    />
                  </div>
                )}

                {section === 1 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#111116]">
                        Select Existing Client
                      </label>
                      <select
                        value={clientData.tenantId}
                        onChange={(e) => {
                          const c = nexoraState.clients.find((x) => x.id === e.target.value);
                          setClientData({
                            ...clientData,
                            tenantId: e.target.value,
                            clientLegalName: c?.companyName ?? clientData.clientLegalName,
                            clientContactPerson:
                              c?.contactPerson ?? clientData.clientContactPerson,
                            clientEmail: c?.email ?? clientData.clientEmail,
                          });
                        }}
                        className="w-full rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm"
                      >
                        {nexoraState.clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.companyName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Field
                      label="Project Name"
                      value={clientData.projectName}
                      onChange={(v) => setClientData({ ...clientData, projectName: v })}
                    />
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#111116]">
                        Project Category
                      </label>
                      <select
                        value={clientData.projectCategory}
                        onChange={(e) =>
                          setClientData({ ...clientData, projectCategory: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm"
                      >
                        {[
                          "Business Website",
                          "E-commerce Website",
                          "Web Application",
                          "Mobile Application",
                          "Custom Software",
                          "SaaS Development",
                          "Other",
                        ].map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Field
                      label="Expected Deliverables"
                      value={clientData.expectedDeliverables}
                      onChange={(v) => setClientData({ ...clientData, expectedDeliverables: v })}
                    />
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-[#111116]">
                        Project Description
                      </label>
                      <textarea
                        rows={2}
                        value={clientData.projectDescription}
                        onChange={(e) =>
                          setClientData({ ...clientData, projectDescription: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}

                {section === 2 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#111116]">Dynamic Scope Builder</p>
                      <button
                        type="button"
                        onClick={() =>
                          setClientData({
                            ...clientData,
                            scopeItems: [
                              ...clientData.scopeItems,
                              {
                                id: `sc-${Date.now()}`,
                                moduleName: "New Module",
                                description: "Module implementation",
                                deliverables: "Tested module",
                                included: true,
                                estimatedCompletion: "Week 4",
                              },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#ECE8FF] px-3 py-1.5 text-xs font-semibold text-[#5425E8]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Scope Item</span>
                      </button>
                    </div>
                    {clientData.scopeItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="grid gap-2 rounded-xl border border-[#E6E6EF] p-3 sm:grid-cols-4"
                      >
                        <input
                          value={item.moduleName}
                          onChange={(e) => {
                            const next = [...clientData.scopeItems];
                            next[idx] = { ...item, moduleName: e.target.value };
                            setClientData({ ...clientData, scopeItems: next });
                          }}
                          placeholder="Module"
                          className="rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs"
                        />
                        <input
                          value={item.description}
                          onChange={(e) => {
                            const next = [...clientData.scopeItems];
                            next[idx] = { ...item, description: e.target.value };
                            setClientData({ ...clientData, scopeItems: next });
                          }}
                          placeholder="Description"
                          className="rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs"
                        />
                        <input
                          value={item.estimatedCompletion}
                          onChange={(e) => {
                            const next = [...clientData.scopeItems];
                            next[idx] = { ...item, estimatedCompletion: e.target.value };
                            setClientData({ ...clientData, scopeItems: next });
                          }}
                          placeholder="Est. Completion"
                          className="rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setClientData({
                              ...clientData,
                              scopeItems: clientData.scopeItems.filter((s) => s.id !== item.id),
                            })
                          }
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    ))}
                    <Field
                      label="Out of Scope"
                      value={clientData.outOfScope}
                      onChange={(v) => setClientData({ ...clientData, outOfScope: v })}
                    />
                  </div>
                )}

                {section === 3 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Frontend Stack"
                      value={clientData.techFrontend}
                      onChange={(v) => setClientData({ ...clientData, techFrontend: v })}
                    />
                    <Field
                      label="Backend Stack"
                      value={clientData.techBackend}
                      onChange={(v) => setClientData({ ...clientData, techBackend: v })}
                    />
                    <Field
                      label="Database"
                      value={clientData.techDatabase}
                      onChange={(v) => setClientData({ ...clientData, techDatabase: v })}
                    />
                    <Field
                      label="Hosting"
                      value={clientData.techHosting}
                      onChange={(v) => setClientData({ ...clientData, techHosting: v })}
                    />
                    <Field
                      label="Project Start Date"
                      type="date"
                      value={clientData.startDate}
                      onChange={(v) => setClientData({ ...clientData, startDate: v })}
                    />
                    <Field
                      label="Final Delivery Date"
                      type="date"
                      value={clientData.finalDeliveryDate}
                      onChange={(v) => setClientData({ ...clientData, finalDeliveryDate: v })}
                    />
                  </div>
                )}

                {section === 4 && (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-4">
                      <Field
                        label="Total Cost"
                        type="number"
                        value={String(clientData.totalCost)}
                        onChange={(v) =>
                          setClientData(
                            recalculateClientFinancials({ ...clientData, totalCost: Number(v) || 0 }),
                          )
                        }
                      />
                      <Field
                        label="Currency"
                        value={clientData.currency}
                        onChange={(v) => setClientData({ ...clientData, currency: v })}
                      />
                      <Field
                        label="GST / Tax (%)"
                        type="number"
                        value={String(clientData.taxPercent)}
                        onChange={(v) =>
                          setClientData(
                            recalculateClientFinancials({ ...clientData, taxPercent: Number(v) || 0 }),
                          )
                        }
                      />
                      <Field
                        label="Final Payable"
                        value={`${clientData.currency} ${clientData.finalPayable.toLocaleString()}`}
                        onChange={() => {}}
                        disabled
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#111116]">
                        Payment Milestones (Total:{" "}
                        {clientData.milestones.reduce((s, m) => s + m.percentage, 0)}%)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setClientData(
                            recalculateClientFinancials({
                              ...clientData,
                              milestones: [
                                ...clientData.milestones,
                                {
                                  id: `ms-${Date.now()}`,
                                  name: "Additional Milestone",
                                  description: "Phase delivery",
                                  percentage: 0,
                                  amount: 0,
                                  dueDate: clientData.finalDeliveryDate,
                                  status: "PENDING",
                                },
                              ],
                            }),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#ECE8FF] px-3 py-1.5 text-xs font-semibold text-[#5425E8]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Milestone</span>
                      </button>
                    </div>

                    {clientData.milestones.map((m, idx) => (
                      <div
                        key={m.id}
                        className="grid gap-2 rounded-xl border border-[#E6E6EF] p-3 sm:grid-cols-4"
                      >
                        <input
                          value={m.name}
                          onChange={(e) => {
                            const next = [...clientData.milestones];
                            next[idx] = { ...m, name: e.target.value };
                            setClientData({ ...clientData, milestones: next });
                          }}
                          className="rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={m.percentage}
                          onChange={(e) => {
                            const next = [...clientData.milestones];
                            next[idx] = { ...m, percentage: Number(e.target.value) || 0 };
                            setClientData(
                              recalculateClientFinancials({ ...clientData, milestones: next }),
                            );
                          }}
                          className="rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs"
                        />
                        <span className="self-center text-xs font-semibold text-[#4935E8]">
                          {clientData.currency} {m.amount.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setClientData(
                              recalculateClientFinancials({
                                ...clientData,
                                milestones: clientData.milestones.filter((x) => x.id !== m.id),
                              }),
                            )
                          }
                          className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {section === 5 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Included Revisions"
                      type="number"
                      value={String(clientData.includedRevisions)}
                      onChange={(v) =>
                        setClientData({ ...clientData, includedRevisions: Number(v) || 0 })
                      }
                    />
                    <Field
                      label="Free Support Period"
                      value={clientData.freeSupportPeriod}
                      onChange={(v) => setClientData({ ...clientData, freeSupportPeriod: v })}
                    />
                    <Field
                      label="Applicable Law"
                      value={clientData.applicableLaw}
                      onChange={(v) => setClientData({ ...clientData, applicableLaw: v })}
                    />
                    <Field
                      label="Signing Place"
                      value={clientData.signingPlace}
                      onChange={(v) => setClientData({ ...clientData, signingPlace: v })}
                    />
                    <div className="sm:col-span-2">
                      <Field
                        label="IP & Source Code Ownership"
                        value={clientData.sourceCodeOwnership}
                        onChange={(v) => setClientData({ ...clientData, sourceCodeOwnership: v })}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* EMPLOYEE SECTIONS */
              <div className="space-y-4">
                {section === 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#111116]">
                        Select Existing Employee
                      </label>
                      <select
                        value={employeeData.employeeId}
                        onChange={(e) => {
                          const emp = nexoraState.employees.find((x) => x.id === e.target.value);
                          setEmployeeData({
                            ...employeeData,
                            employeeId: e.target.value,
                            employeeFullName: emp?.name ?? employeeData.employeeFullName,
                            email: emp?.email ?? employeeData.email,
                          });
                        }}
                        className="w-full rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm"
                      >
                        {nexoraState.employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name} ({emp.email})
                          </option>
                        ))}
                      </select>
                    </div>
                    <Field
                      label="Employee Full Name"
                      value={employeeData.employeeFullName}
                      onChange={(v) => setEmployeeData({ ...employeeData, employeeFullName: v })}
                    />
                    <Field
                      label="Employee ID / Code"
                      value={employeeData.employeeCode}
                      onChange={(v) => setEmployeeData({ ...employeeData, employeeCode: v })}
                    />
                    <Field
                      label="Email"
                      value={employeeData.email}
                      onChange={(v) => setEmployeeData({ ...employeeData, email: v })}
                    />
                    <Field
                      label="Phone"
                      value={employeeData.phone}
                      onChange={(v) => setEmployeeData({ ...employeeData, phone: v })}
                    />
                    <Field
                      label="Department"
                      value={employeeData.department}
                      onChange={(v) => setEmployeeData({ ...employeeData, department: v })}
                    />
                  </div>
                )}

                {section === 1 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Designation"
                      value={employeeData.designation}
                      onChange={(v) => setEmployeeData({ ...employeeData, designation: v })}
                    />
                    <Field
                      label="Joining Date"
                      type="date"
                      value={employeeData.joiningDate}
                      onChange={(v) => setEmployeeData({ ...employeeData, joiningDate: v })}
                    />
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#111116]">
                        Employment Type
                      </label>
                      <select
                        value={employeeData.employmentType}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            employmentType: e.target.value as EmployeeAgreementData["employmentType"],
                          })
                        }
                        className="w-full rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm"
                      >
                        <option value="Full-Time">Full-Time</option>
                        <option value="Part-Time">Part-Time</option>
                        <option value="Contract">Contract</option>
                        <option value="Internship">Internship</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#111116]">
                        Work Arrangement
                      </label>
                      <select
                        value={employeeData.workArrangement}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            workArrangement: e.target.value as EmployeeAgreementData["workArrangement"],
                          })
                        }
                        className="w-full rounded-lg border border-[#E6E6EF] bg-white px-3 py-2 text-sm"
                      >
                        <option value="On-site">On-site</option>
                        <option value="Remote">Remote</option>
                        <option value="Hybrid">Hybrid</option>
                      </select>
                    </div>
                  </div>
                )}

                {section === 2 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#111116]">Job Responsibilities</p>
                      <button
                        type="button"
                        onClick={() =>
                          setEmployeeData({
                            ...employeeData,
                            responsibilities: [
                              ...employeeData.responsibilities,
                              {
                                id: `resp-${Date.now()}`,
                                title: "New Responsibility",
                                description: "Deliver assigned sprint tasks",
                                department: employeeData.department,
                                deliverables: "Code & documentation",
                              },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#ECE8FF] px-3 py-1.5 text-xs font-semibold text-[#5425E8]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Responsibility</span>
                      </button>
                    </div>
                    {employeeData.responsibilities.map((r, idx) => (
                      <div
                        key={r.id}
                        className="grid gap-2 rounded-xl border border-[#E6E6EF] p-3 sm:grid-cols-3"
                      >
                        <input
                          value={r.title}
                          onChange={(e) => {
                            const next = [...employeeData.responsibilities];
                            next[idx] = { ...r, title: e.target.value };
                            setEmployeeData({ ...employeeData, responsibilities: next });
                          }}
                          className="rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs"
                        />
                        <input
                          value={r.description}
                          onChange={(e) => {
                            const next = [...employeeData.responsibilities];
                            next[idx] = { ...r, description: e.target.value };
                            setEmployeeData({ ...employeeData, responsibilities: next });
                          }}
                          className="rounded-lg border border-[#E6E6EF] px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEmployeeData({
                              ...employeeData,
                              responsibilities: employeeData.responsibilities.filter(
                                (x) => x.id !== r.id,
                              ),
                            })
                          }
                          className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {section === 3 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Monthly Salary (INR)"
                      type="number"
                      value={String(employeeData.monthlySalary)}
                      onChange={(v) =>
                        setEmployeeData({
                          ...employeeData,
                          monthlySalary: Number(v) || 0,
                          annualCtc: (Number(v) || 0) * 12,
                        })
                      }
                    />
                    <Field
                      label="Annual CTC (INR)"
                      type="number"
                      value={String(employeeData.annualCtc)}
                      onChange={(v) =>
                        setEmployeeData({ ...employeeData, annualCtc: Number(v) || 0 })
                      }
                    />
                    <Field
                      label="Working Days"
                      value={employeeData.workingDays}
                      onChange={(v) => setEmployeeData({ ...employeeData, workingDays: v })}
                    />
                    <Field
                      label="Shift Timing"
                      value={`${employeeData.startTime} - ${employeeData.endTime}`}
                      onChange={(v) => setEmployeeData({ ...employeeData, startTime: v })}
                    />
                  </div>
                )}

                {section === 4 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Probation Duration"
                      value={employeeData.probationDuration}
                      onChange={(v) => setEmployeeData({ ...employeeData, probationDuration: v })}
                    />
                    <Field
                      label="Casual Leave (Days/Year)"
                      type="number"
                      value={String(employeeData.casualLeave)}
                      onChange={(v) =>
                        setEmployeeData({ ...employeeData, casualLeave: Number(v) || 0 })
                      }
                    />
                    <Field
                      label="Sick Leave (Days/Year)"
                      type="number"
                      value={String(employeeData.sickLeave)}
                      onChange={(v) =>
                        setEmployeeData({ ...employeeData, sickLeave: Number(v) || 0 })
                      }
                    />
                    <Field
                      label="Earned Leave (Days/Year)"
                      type="number"
                      value={String(employeeData.earnedLeave)}
                      onChange={(v) =>
                        setEmployeeData({ ...employeeData, earnedLeave: Number(v) || 0 })
                      }
                    />
                  </div>
                )}

                {section === 5 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Company Assets"
                      value={employeeData.companyAssets}
                      onChange={(v) => setEmployeeData({ ...employeeData, companyAssets: v })}
                    />
                    <Field
                      label="Notice Period"
                      value={employeeData.noticePeriod}
                      onChange={(v) => setEmployeeData({ ...employeeData, noticePeriod: v })}
                    />
                    <Field
                      label="Applicable Law"
                      value={employeeData.applicableLaw}
                      onChange={(v) => setEmployeeData({ ...employeeData, applicableLaw: v })}
                    />
                    <Field
                      label="Signing Place"
                      value={employeeData.signingPlace}
                      onChange={(v) => setEmployeeData({ ...employeeData, signingPlace: v })}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E6E6EF] bg-[#F7F6FF] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E6E6EF] bg-white px-4 py-2 text-xs font-semibold text-[#111116]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#4935E8] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3A28CC]"
            >
              {editingContract ? "Save New Version" : "Save Contract Draft"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-[#111116]">{label}</label>
      <input
        type={type}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[#E6E6EF] px-3 py-2 text-sm disabled:bg-[#F7F6FF]"
      />
    </div>
  );
}
