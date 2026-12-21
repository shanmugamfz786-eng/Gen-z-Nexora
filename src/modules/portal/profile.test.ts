import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { ConflictError, NotFoundError } from "@/lib/errors";
import {
  getTenantProfile,
  reviewTenantProfile,
  saveProfileDraft,
  submitTenantProfile,
  type ClientProfileRecord,
  type ProfileRepo,
} from "@/modules/portal/profile";

function createInMemoryProfileRepo(tenantIds: string[]) {
  const store = new Map<string, ClientProfileRecord>();
  for (const tenantId of tenantIds) {
    store.set(tenantId, {
      tenantId,
      profileStatus: "NOT_STARTED",
      registeredName: null,
      address: null,
      website: null,
      industry: null,
      gstNumber: null,
      designation: null,
      alternateEmail: null,
      alternatePhone: null,
      serviceRequired: null,
      requirements: null,
      expectedBudget: null,
      expectedCompletionDate: null,
      reviewNotes: null,
      submittedAt: null,
      reviewedAt: null,
    });
  }

  const repo: ProfileRepo = {
    async getByTenantId(tenantId) {
      return store.get(tenantId) ?? null;
    },
    async upsertDraft(input) {
      const existing = store.get(input.tenantId)!;
      const updated: ClientProfileRecord = {
        ...existing,
        profileStatus: input.nextStatus,
        registeredName: input.data.registeredName || null,
        address: input.data.address || null,
        website: input.data.website || null,
        industry: input.data.industry || null,
        gstNumber: input.data.gstNumber || null,
        designation: input.data.designation || null,
        alternateEmail: input.data.alternateEmail || null,
        alternatePhone: input.data.alternatePhone || null,
        serviceRequired: input.data.serviceRequired || null,
        requirements: input.data.requirements || null,
        expectedBudget: input.data.expectedBudget ?? null,
        expectedCompletionDate: input.data.expectedCompletionDate || null,
        submittedAt: input.submittedAt ?? existing.submittedAt,
      };
      store.set(input.tenantId, updated);
      return updated;
    },
    async reviewProfile(input) {
      const existing = store.get(input.tenantId)!;
      const updated: ClientProfileRecord = {
        ...existing,
        profileStatus: input.decision,
        reviewNotes: input.reviewNotes,
        reviewedAt: new Date(),
      };
      store.set(input.tenantId, updated);
      return updated;
    },
  };

  return { repo };
}

describe("client onboarding profile", () => {
  it("supports saving a partial draft, validating submit, and admin review", async () => {
    const { repo } = createInMemoryProfileRepo(["tenant-a"]);

    // Save partial draft
    const draft = await saveProfileDraft(
      "tenant-a",
      "user-a",
      { registeredName: "Acme Corp LLC" },
      "req-1",
      repo,
    );
    expect(draft.profileStatus).toBe("IN_PROGRESS");
    expect(draft.registeredName).toBe("Acme Corp LLC");

    // Incomplete submit must fail validation
    await expect(
      submitTenantProfile("tenant-a", "user-a", { registeredName: "Acme Corp LLC" }, "req-2", repo),
    ).rejects.toBeInstanceOf(ZodError);

    // Complete submit succeeds
    const submitted = await submitTenantProfile(
      "tenant-a",
      "user-a",
      {
        registeredName: "Acme Corp LLC",
        address: "100 Main St, Austin, TX",
        industry: "Robotics",
        designation: "CTO",
        serviceRequired: "AI Portal Build",
        requirements: "Build a multi-tenant client portal with secure document exchange.",
      },
      "req-3",
      repo,
    );
    expect(submitted.profileStatus).toBe("SUBMITTED");
    expect(submitted.submittedAt).not.toBeNull();

    // Admin requests changes
    const changesRequested = await reviewTenantProfile(
      "tenant-a",
      "admin-1",
      { decision: "CHANGES_REQUESTED", reviewNotes: "Please add target timeline." },
      "req-4",
      repo,
    );
    expect(changesRequested.profileStatus).toBe("CHANGES_REQUESTED");
    expect(changesRequested.reviewNotes).toBe("Please add target timeline.");

    // Admin approves
    const approved = await reviewTenantProfile(
      "tenant-a",
      "admin-1",
      { decision: "APPROVED" },
      "req-5",
      repo,
    );
    expect(approved.profileStatus).toBe("APPROVED");

    // Approved profile cannot be overwritten as draft
    await expect(
      saveProfileDraft("tenant-a", "user-a", { registeredName: "Hacked" }, "req-6", repo),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("rejects unknown tenant profile lookups", async () => {
    const { repo } = createInMemoryProfileRepo(["tenant-a"]);
    await expect(getTenantProfile("tenant-b", repo)).rejects.toBeInstanceOf(NotFoundError);
  });
});
