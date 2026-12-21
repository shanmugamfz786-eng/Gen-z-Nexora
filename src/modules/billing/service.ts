import crypto from "node:crypto";
import type { InvoiceStatus, PaymentStatus } from "@prisma/client";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ConflictError, NotFoundError, UnauthorizedError } from "@/lib/errors";

export const createInvoiceSchema = z.object({
  tenantId: z.string().uuid(),
  projectId: z.string().uuid().optional().nullable(),
  invoiceNumber: z.string().trim().min(2).max(64),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()),
  subtotal: z.number().nonnegative().max(100_000_000),
  taxAmount: z.number().nonnegative().max(100_000_000).default(0),
  dueDate: z.string().trim(),
});

export const paymentWebhookSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(128),
  invoiceId: z.string().uuid(),
  provider: z.string().trim().min(2).max(64),
  providerReference: z.string().trim().max(128).optional().nullable(),
  amount: z.number().positive().max(100_000_000),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()),
  status: z.enum(["SUCCEEDED", "FAILED", "REFUNDED"]),
});

export interface InvoiceRecord {
  id: string;
  tenantId: string;
  projectId: string | null;
  invoiceNumber: string;
  currency: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  dueDate: Date;
  status: InvoiceStatus;
  createdAt: Date;
}

export interface PaymentRecord {
  id: string;
  tenantId: string;
  invoiceId: string;
  provider: string;
  providerReference: string | null;
  idempotencyKey: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  verifiedAt: Date | null;
}

export interface BillingRepo {
  createInvoice(input: {
    tenantId: string;
    projectId: string | null;
    invoiceNumber: string;
    currency: string;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    dueDate: Date;
    actorUserId: string;
    requestId: string;
  }): Promise<InvoiceRecord>;
  listInvoicesByTenant(tenantId: string): Promise<InvoiceRecord[]>;
  findInvoiceById(invoiceId: string): Promise<InvoiceRecord | null>;
  findPaymentByIdempotencyKey(key: string): Promise<PaymentRecord | null>;
  recordVerifiedPaymentAndReconcile(input: {
    tenantId: string;
    invoiceId: string;
    provider: string;
    providerReference: string | null;
    idempotencyKey: string;
    amount: number;
    currency: string;
    status: PaymentStatus;
    requestId: string;
  }): Promise<{ payment: PaymentRecord; invoiceStatus: InvoiceStatus }>;
}

export function verifyWebhookHmacSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  webhookSecret: string | undefined,
): boolean {
  if (!signatureHeader || !webhookSecret) return false;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const sigBuf = Buffer.from(signatureHeader.trim().toLowerCase(), "utf8");
  const expBuf = Buffer.from(expected.toLowerCase(), "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export const prismaBillingRepo: BillingRepo = {
  async createInvoice(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const existing = await tx.invoice.findUnique({
        where: {
          tenantId_invoiceNumber: {
            tenantId: input.tenantId,
            invoiceNumber: input.invoiceNumber,
          },
        },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictError("Invoice number already exists", "DUPLICATE_INVOICE");
      }

      const inv = await tx.invoice.create({
        data: {
          tenantId: input.tenantId,
          projectId: input.projectId,
          invoiceNumber: input.invoiceNumber,
          currency: input.currency,
          subtotal: input.subtotal,
          taxAmount: input.taxAmount,
          totalAmount: input.totalAmount,
          dueDate: input.dueDate,
          status: "ISSUED",
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: "INVOICE_CREATED",
          targetType: "Invoice",
          targetId: inv.id,
          requestId: input.requestId,
        },
      });

      return {
        ...inv,
        subtotal: Number(inv.subtotal),
        taxAmount: Number(inv.taxAmount),
        totalAmount: Number(inv.totalAmount),
      };
    });
  },

  async listInvoicesByTenant(tenantId) {
    const db = getDb();
    const rows = await db.invoice.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((inv) => ({
      ...inv,
      subtotal: Number(inv.subtotal),
      taxAmount: Number(inv.taxAmount),
      totalAmount: Number(inv.totalAmount),
    }));
  },

  async findInvoiceById(invoiceId) {
    const db = getDb();
    const inv = await db.invoice.findUnique({ where: { id: invoiceId } });
    if (!inv) return null;
    return {
      ...inv,
      subtotal: Number(inv.subtotal),
      taxAmount: Number(inv.taxAmount),
      totalAmount: Number(inv.totalAmount),
    };
  },

  async findPaymentByIdempotencyKey(key) {
    const db = getDb();
    const p = await db.payment.findUnique({ where: { idempotencyKey: key } });
    if (!p) return null;
    return { ...p, amount: Number(p.amount) };
  },

  async recordVerifiedPaymentAndReconcile(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          tenantId: input.tenantId,
          invoiceId: input.invoiceId,
          provider: input.provider,
          providerReference: input.providerReference,
          idempotencyKey: input.idempotencyKey,
          amount: input.amount,
          currency: input.currency,
          status: input.status,
          verifiedAt: new Date(),
        },
      });

      const inv = await tx.invoice.findUniqueOrThrow({ where: { id: input.invoiceId } });
      const succeededPayments = await tx.payment.findMany({
        where: { invoiceId: input.invoiceId, status: "SUCCEEDED" },
        select: { amount: true },
      });

      const paidTotal = succeededPayments.reduce((sum, p) => sum + Number(p.amount), 0);
      let nextStatus: InvoiceStatus = inv.status;
      if (paidTotal >= Number(inv.totalAmount)) {
        nextStatus = "PAID";
      } else if (paidTotal > 0) {
        nextStatus = "PARTIALLY_PAID";
      }

      if (nextStatus !== inv.status) {
        await tx.invoice.update({
          where: { id: inv.id },
          data: { status: nextStatus },
        });
      }

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          action: "PAYMENT_WEBHOOK_RECORDED",
          targetType: "Payment",
          targetId: payment.id,
          requestId: input.requestId,
          metadataJson: { status: input.status, invoiceStatus: nextStatus },
        },
      });

      return {
        payment: { ...payment, amount: Number(payment.amount) },
        invoiceStatus: nextStatus,
      };
    });
  },
};

export async function createAdminInvoice(
  actorUserId: string,
  rawInput: unknown,
  requestId: string,
  repo: BillingRepo = prismaBillingRepo,
): Promise<InvoiceRecord> {
  const input = createInvoiceSchema.parse(rawInput);
  const dueDate = new Date(input.dueDate);
  if (Number.isNaN(dueDate.getTime())) {
    throw new ConflictError("Invalid due date", "INVALID_DATE");
  }
  const totalAmount = Number((input.subtotal + input.taxAmount).toFixed(2));
  return repo.createInvoice({
    tenantId: input.tenantId,
    projectId: input.projectId ?? null,
    invoiceNumber: input.invoiceNumber,
    currency: input.currency,
    subtotal: input.subtotal,
    taxAmount: input.taxAmount,
    totalAmount,
    dueDate,
    actorUserId,
    requestId,
  });
}

export async function processVerifiedPaymentWebhook(
  rawBody: string,
  signatureHeader: string | null | undefined,
  webhookSecret: string | undefined,
  requestId: string,
  repo: BillingRepo = prismaBillingRepo,
): Promise<{ idempotentReplay: boolean; payment: PaymentRecord; invoiceStatus: InvoiceStatus }> {
  if (!verifyWebhookHmacSignature(rawBody, signatureHeader, webhookSecret)) {
    throw new UnauthorizedError("Invalid payment webhook signature", "INVALID_WEBHOOK_SIGNATURE");
  }

  const payload = paymentWebhookSchema.parse(JSON.parse(rawBody));
  const existing = await repo.findPaymentByIdempotencyKey(payload.idempotencyKey);
  const invoice = await repo.findInvoiceById(payload.invoiceId);

  if (!invoice) {
    throw new NotFoundError("Invoice not found", "INVOICE_NOT_FOUND");
  }

  if (existing) {
    return {
      idempotentReplay: true,
      payment: existing,
      invoiceStatus: invoice.status,
    };
  }

  const result = await repo.recordVerifiedPaymentAndReconcile({
    tenantId: invoice.tenantId,
    invoiceId: invoice.id,
    provider: payload.provider,
    providerReference: payload.providerReference ?? null,
    idempotencyKey: payload.idempotencyKey,
    amount: payload.amount,
    currency: payload.currency,
    status: payload.status,
    requestId,
  });

  return {
    idempotentReplay: false,
    payment: result.payment,
    invoiceStatus: result.invoiceStatus,
  };
}
