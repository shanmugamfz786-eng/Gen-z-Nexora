import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { UnauthorizedError } from "@/lib/errors";
import {
  createAdminInvoice,
  processVerifiedPaymentWebhook,
  type BillingRepo,
  type InvoiceRecord,
  type PaymentRecord,
} from "@/modules/billing/service";

function createInMemoryBillingRepo() {
  const invoices = new Map<string, InvoiceRecord>();
  const payments: PaymentRecord[] = [];
  let seq = 1;

  const repo: BillingRepo = {
    async createInvoice(input) {
      const id = `22222222-2222-4222-8222-${String(seq++).padStart(12, "0")}`;
      const inv: InvoiceRecord = {
        id,
        tenantId: input.tenantId,
        projectId: input.projectId,
        invoiceNumber: input.invoiceNumber,
        currency: input.currency,
        subtotal: input.subtotal,
        taxAmount: input.taxAmount,
        totalAmount: input.totalAmount,
        dueDate: input.dueDate,
        status: "ISSUED",
        createdAt: new Date(),
      };
      invoices.set(id, inv);
      return inv;
    },
    async listInvoicesByTenant(tenantId) {
      return [...invoices.values()].filter((i) => i.tenantId === tenantId);
    },
    async findInvoiceById(invoiceId) {
      return invoices.get(invoiceId) ?? null;
    },
    async findPaymentByIdempotencyKey(key) {
      return payments.find((p) => p.idempotencyKey === key) ?? null;
    },
    async recordVerifiedPaymentAndReconcile(input) {
      const payment: PaymentRecord = {
        id: `pay-${seq++}`,
        tenantId: input.tenantId,
        invoiceId: input.invoiceId,
        provider: input.provider,
        providerReference: input.providerReference,
        idempotencyKey: input.idempotencyKey,
        amount: input.amount,
        currency: input.currency,
        status: input.status,
        verifiedAt: new Date(),
      };
      payments.push(payment);

      const inv = invoices.get(input.invoiceId)!;
      const paidTotal = payments
        .filter((p) => p.invoiceId === inv.id && p.status === "SUCCEEDED")
        .reduce((sum, p) => sum + p.amount, 0);

      if (paidTotal >= inv.totalAmount) {
        inv.status = "PAID";
      } else if (paidTotal > 0) {
        inv.status = "PARTIALLY_PAID";
      }

      return { payment, invoiceStatus: inv.status };
    },
  };

  return { repo, payments };
}

function signBody(body: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(body, "utf8").digest("hex");
}

describe("billing, HMAC webhook verification & idempotency", () => {
  const tenantA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const secret = "super-secret-webhook-signing-key";

  it("rejects invalid webhook signatures and reconciles partial/full payments idempotently", async () => {
    const { repo, payments } = createInMemoryBillingRepo();
    const invoice = await createAdminInvoice(
      "admin-1",
      {
        tenantId: tenantA,
        invoiceNumber: "INV-1001",
        currency: "USD",
        subtotal: 1000,
        taxAmount: 100,
        dueDate: "2027-01-15",
      },
      "req-1",
      repo,
    );
    expect(invoice.totalAmount).toBe(1100);

    const partialBody = JSON.stringify({
      idempotencyKey: "evt_partial_001",
      invoiceId: invoice.id,
      provider: "stripe",
      providerReference: "pi_1",
      amount: 500,
      currency: "USD",
      status: "SUCCEEDED",
    });

    // Invalid signature rejected
    await expect(
      processVerifiedPaymentWebhook(partialBody, "bad-signature", secret, "req-2", repo),
    ).rejects.toBeInstanceOf(UnauthorizedError);

    // Valid partial payment
    const partialRes = await processVerifiedPaymentWebhook(
      partialBody,
      signBody(partialBody, secret),
      secret,
      "req-3",
      repo,
    );
    expect(partialRes.idempotentReplay).toBe(false);
    expect(partialRes.invoiceStatus).toBe("PARTIALLY_PAID");

    // Duplicate webhook replay does NOT double-credit
    const replayRes = await processVerifiedPaymentWebhook(
      partialBody,
      signBody(partialBody, secret),
      secret,
      "req-4",
      repo,
    );
    expect(replayRes.idempotentReplay).toBe(true);
    expect(payments).toHaveLength(1);

    // Remaining balance completes invoice -> PAID
    const finalBody = JSON.stringify({
      idempotencyKey: "evt_final_002",
      invoiceId: invoice.id,
      provider: "stripe",
      providerReference: "pi_2",
      amount: 600,
      currency: "USD",
      status: "SUCCEEDED",
    });
    const finalRes = await processVerifiedPaymentWebhook(
      finalBody,
      signBody(finalBody, secret),
      secret,
      "req-5",
      repo,
    );
    expect(finalRes.invoiceStatus).toBe("PAID");
    expect(payments).toHaveLength(2);
  });
});
