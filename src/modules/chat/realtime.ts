import crypto from "node:crypto";
import Ably from "ably";
import type { OutboxStatus, Prisma } from "@prisma/client";
import { getDb } from "@/lib/db";
import { logger } from "@/lib/logger";

export type RealtimeMode = "ably" | "polling";

export const MAX_OUTBOX_ATTEMPTS = 5;
export const OUTBOX_LOCK_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes
const TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes

export interface RealtimeSubscriptionConfig {
  mode: RealtimeMode;
  channel: string;
  pollIntervalMs: number;
  tokenRequest?: Ably.TokenRequest;
}

export function buildProjectChannelName(tenantId: string, projectId: string): string {
  return `private:tenant:${tenantId}:project:${projectId}`;
}

/**
 * Ably is the primary realtime provider.
 * Polling is used only as an explicit fallback when ABLY_API_KEY is not configured.
 */
export function getRealtimeMode(
  env: Record<string, string | undefined> = process.env,
): RealtimeMode {
  return env.ABLY_API_KEY && env.ABLY_API_KEY.trim().length > 0 ? "ably" : "polling";
}

export function verifyOutboxCronSecret(
  authHeader: string | null | undefined,
  cronSecret: string | undefined,
): boolean {
  if (!authHeader || !cronSecret || cronSecret.trim().length < 16) {
    return false;
  }
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) {
    return false;
  }
  const provided = authHeader.slice(prefix.length).trim();
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(cronSecret.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface AblyAuthProvider {
  createTokenRequest(input: {
    clientId: string;
    channel: string;
  }): Promise<Ably.TokenRequest>;
}

export interface AblyPublishProvider {
  publish(channel: string, eventName: string, payload: unknown, messageId?: string): Promise<void>;
}

export function createAblyServerProviders(apiKey: string): {
  auth: AblyAuthProvider;
  publisher: AblyPublishProvider;
} {
  const rest = new Ably.Rest({ key: apiKey });
  return {
    auth: {
      async createTokenRequest({ clientId, channel }) {
        return rest.auth.createTokenRequest({
          clientId,
          capability: JSON.stringify({ [channel]: ["subscribe"] }),
          ttl: TOKEN_TTL_MS,
        });
      },
    },
    publisher: {
      async publish(channel, eventName, payload, messageId) {
        await rest.channels.get(channel).publish({
          ...(messageId ? { id: messageId } : {}),
          name: eventName,
          data: payload,
        });
      },
    },
  };
}

export async function createAuthorizedSubscriptionConfig(
  input: {
    userId: string;
    tenantId: string;
    projectId: string;
  },
  options: {
    env?: Record<string, string | undefined>;
    authProvider?: AblyAuthProvider;
  } = {},
): Promise<RealtimeSubscriptionConfig> {
  const env = options.env ?? process.env;
  const channel = buildProjectChannelName(input.tenantId, input.projectId);
  const mode = getRealtimeMode(env);

  if (mode === "polling") {
    return {
      mode: "polling",
      channel,
      pollIntervalMs: 4000,
    };
  }

  const authProvider =
    options.authProvider ?? createAblyServerProviders(env.ABLY_API_KEY!).auth;

  const tokenRequest = await authProvider.createTokenRequest({
    clientId: input.userId,
    channel,
  });

  return {
    mode: "ably",
    channel,
    pollIntervalMs: 4000,
    tokenRequest,
  };
}

export interface OutboxRecord {
  id: string;
  tenantId: string;
  channel: string;
  eventName: string;
  payloadJson: unknown;
  status: OutboxStatus;
  attempts: number;
  lastError: string | null;
  lockedAt: Date | null;
  lockedBy: string | null;
  nextAttemptAt: Date;
  publishedAt: Date | null;
}

export interface OutboxRepo {
  claimDueEvents(limit: number, now: Date, workerId: string): Promise<OutboxRecord[]>;
  markPublished(id: string, publishedAt: Date, workerId?: string): Promise<void>;
  markRetryOrFailed(input: {
    id: string;
    attempts: number;
    status: OutboxStatus;
    lastError: string;
    nextAttemptAt: Date;
    workerId?: string;
  }): Promise<void>;
  requeueFailedEvents(input: {
    tenantId?: string;
    now: Date;
  }): Promise<number>;
  getSummary(tenantId?: string): Promise<{
    pending: number;
    processing: number;
    published: number;
    failed: number;
  }>;
}

export const prismaOutboxRepo: OutboxRepo = {
  async claimDueEvents(limit, now, workerId) {
    const db = getDb();
    const staleThreshold = new Date(now.getTime() - OUTBOX_LOCK_TIMEOUT_MS);

    const candidates = await db.realtimeOutbox.findMany({
      where: {
        attempts: { lt: MAX_OUTBOX_ATTEMPTS },
        OR: [
          {
            status: "PENDING",
            nextAttemptAt: { lte: now },
          },
          {
            status: "PROCESSING",
            lockedAt: { lte: staleThreshold },
          },
        ],
      },
      orderBy: { createdAt: "asc" },
      take: limit,
    });

    const claimed: OutboxRecord[] = [];
    for (const candidate of candidates) {
      // Optimistic compare-and-swap claim prevents concurrent workers from processing the same row
      const res = await db.realtimeOutbox.updateMany({
        where: {
          id: candidate.id,
          status: candidate.status,
          lockedAt: candidate.lockedAt,
        },
        data: {
          status: "PROCESSING",
          lockedAt: now,
          lockedBy: workerId,
        },
      });

      if (res.count === 1) {
        claimed.push({
          ...candidate,
          status: "PROCESSING",
          lockedAt: now,
          lockedBy: workerId,
        });
      }
    }

    return claimed;
  },

  async markPublished(id, publishedAt, workerId) {
    const db = getDb();
    await db.realtimeOutbox.updateMany({
      where: {
        id,
        ...(workerId ? { lockedBy: workerId } : {}),
      },
      data: {
        status: "PUBLISHED",
        publishedAt,
        lastError: null,
        lockedAt: null,
        lockedBy: null,
      },
    });
  },

  async markRetryOrFailed(input) {
    const db = getDb();
    await db.realtimeOutbox.updateMany({
      where: {
        id: input.id,
        ...(input.workerId ? { lockedBy: input.workerId } : {}),
      },
      data: {
        attempts: input.attempts,
        status: input.status,
        lastError: input.lastError,
        nextAttemptAt: input.nextAttemptAt,
        lockedAt: null,
        lockedBy: null,
      },
    });
  },

  async requeueFailedEvents(input) {
    const db = getDb();
    const res = await db.realtimeOutbox.updateMany({
      where: {
        status: "FAILED",
        ...(input.tenantId ? { tenantId: input.tenantId } : {}),
      },
      data: {
        status: "PENDING",
        attempts: 0,
        lastError: null,
        lockedAt: null,
        lockedBy: null,
        nextAttemptAt: input.now,
      },
    });
    return res.count;
  },

  async getSummary(tenantId) {
    const db = getDb();
    const base = tenantId ? { tenantId } : undefined;
    const [pending, processing, published, failed] = await Promise.all([
      db.realtimeOutbox.count({ where: { ...base, status: "PENDING" } }),
      db.realtimeOutbox.count({ where: { ...base, status: "PROCESSING" } }),
      db.realtimeOutbox.count({ where: { ...base, status: "PUBLISHED" } }),
      db.realtimeOutbox.count({ where: { ...base, status: "FAILED" } }),
    ]);
    return { pending, processing, published, failed };
  },
};

export async function deliverOutboxEvent(
  event: Pick<OutboxRecord, "id" | "channel" | "eventName" | "payloadJson" | "attempts">,
  options: {
    publisher?: AblyPublishProvider;
    outboxRepo?: OutboxRepo;
    env?: Record<string, string | undefined>;
    workerId?: string;
  } = {},
): Promise<{ delivered: boolean; status: OutboxStatus }> {
  const env = options.env ?? process.env;
  const outboxRepo = options.outboxRepo ?? prismaOutboxRepo;

  if (getRealtimeMode(env) === "polling" && !options.publisher) {
    await outboxRepo.markPublished(event.id, new Date(), options.workerId);
    return { delivered: true, status: "PUBLISHED" };
  }

  const publisher =
    options.publisher ?? createAblyServerProviders(env.ABLY_API_KEY!).publisher;

  try {
    // Pass event.id as Ably message id for idempotent deduplication on retries
    await publisher.publish(
      event.channel,
      event.eventName,
      event.payloadJson as Prisma.JsonValue,
      event.id,
    );
    await outboxRepo.markPublished(event.id, new Date(), options.workerId);
    return { delivered: true, status: "PUBLISHED" };
  } catch (error) {
    const nextAttempts = event.attempts + 1;
    const status: OutboxStatus =
      nextAttempts >= MAX_OUTBOX_ATTEMPTS ? "FAILED" : "PENDING";
    const backoffMs = Math.min(60_000, 1000 * 2 ** nextAttempts);
    const lastError =
      error instanceof Error ? error.message.slice(0, 500) : "Ably publish failed";

    await outboxRepo.markRetryOrFailed({
      id: event.id,
      attempts: nextAttempts,
      status,
      lastError,
      nextAttemptAt: new Date(Date.now() + backoffMs),
      workerId: options.workerId,
    });

    logger.warn("Ably outbox publish failed; scheduled retry", {
      outboxId: event.id,
      channel: event.channel,
      attempts: nextAttempts,
      status,
    });

    return { delivered: false, status };
  }
}

export async function retryPendingOutboxEvents(
  options: {
    limit?: number;
    workerId?: string;
    now?: Date;
    publisher?: AblyPublishProvider;
    outboxRepo?: OutboxRepo;
    env?: Record<string, string | undefined>;
  } = {},
): Promise<{ workerId: string; processed: number; delivered: number; failed: number }> {
  const outboxRepo = options.outboxRepo ?? prismaOutboxRepo;
  const workerId = options.workerId ?? `worker-${crypto.randomUUID().slice(0, 8)}`;
  const now = options.now ?? new Date();
  const claimed = await outboxRepo.claimDueEvents(options.limit ?? 50, now, workerId);

  let delivered = 0;
  let failed = 0;

  for (const evt of claimed) {
    const res = await deliverOutboxEvent(evt, { ...options, workerId });
    if (res.delivered) delivered++;
    else failed++;
  }

  return { workerId, processed: claimed.length, delivered, failed };
}

export async function requeueFailedOutboxEvents(
  options: {
    tenantId?: string;
    outboxRepo?: OutboxRepo;
  } = {},
): Promise<{ requeuedCount: number }> {
  const outboxRepo = options.outboxRepo ?? prismaOutboxRepo;
  const requeuedCount = await outboxRepo.requeueFailedEvents({
    tenantId: options.tenantId,
    now: new Date(),
  });
  return { requeuedCount };
}
