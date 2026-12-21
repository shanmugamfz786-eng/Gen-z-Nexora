import { describe, expect, it } from "vitest";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import {
  buildProjectChannelName,
  createAblyServerProviders,
  getRealtimeMode,
  MAX_OUTBOX_ATTEMPTS,
  OUTBOX_LOCK_TIMEOUT_MS,
  requeueFailedOutboxEvents,
  retryPendingOutboxEvents,
  verifyOutboxCronSecret,
  type AblyPublishProvider,
  type OutboxRecord,
  type OutboxRepo,
} from "@/modules/chat/realtime";
import {
  authorizeProjectChatSubscription,
  listProjectMessages,
  markUserNotificationRead,
  sendProjectMessage,
  type ChatMessageRecord,
  type ChatRepo,
  type NotificationRecord,
} from "@/modules/chat/service";

function createInMemoryChatAndOutbox(seed: {
  projects: Record<string, { tenantId: string; tenantActive: boolean; assignedEmployees: string[] }>;
  activeMembers: Record<string, string[]>;
  docs: Record<string, { tenantId: string; name: string; active: boolean; internal: boolean }>;
}) {
  const conversations = new Map<string, string>();
  const messages: ChatMessageRecord[] = [];
  const notifications: NotificationRecord[] = [];
  const outbox: OutboxRecord[] = [];
  let seq = 1;

  const repo: ChatRepo = {
    async verifyProjectAccess(tenantId, projectId, actor) {
      const p = seed.projects[projectId];
      if (!p || p.tenantId !== tenantId || !p.tenantActive) return false;
      if (actor.globalRole !== "MASTER_ADMIN") {
        const members = seed.activeMembers[tenantId] ?? [];
        if (!members.includes(actor.userId)) return false;
      }
      if (actor.globalRole === "EMPLOYEE") {
        return p.assignedEmployees.includes(actor.userId);
      }
      return true;
    },
    async getOrCreateConversation(tenantId, projectId) {
      const key = `${tenantId}:${projectId}`;
      let id = conversations.get(key);
      if (!id) {
        id = `conv-${seq++}`;
        conversations.set(key, id);
      }
      return { id };
    },
    async listMessages(tenantId, conversationId) {
      return messages.filter((m) => m.tenantId === tenantId && m.conversationId === conversationId);
    },
    async validateAttachments(tenantId, documentIds, allowInternal) {
      const valid: Array<{ id: string; name: string }> = [];
      for (const id of documentIds) {
        const d = seed.docs[id];
        if (d && d.tenantId === tenantId && d.active && (allowInternal || !d.internal)) {
          valid.push({ id, name: d.name });
        }
      }
      return valid;
    },
    async createMessageAndOutbox(input) {
      const msg: ChatMessageRecord = {
        id: `msg-${seq++}`,
        tenantId: input.tenantId,
        conversationId: input.conversationId,
        senderUserId: input.senderUserId,
        senderName: "Sender",
        body: input.body,
        createdAt: new Date(),
        attachments: input.attachmentIds.map((id) => ({
          documentId: id,
          name: seed.docs[id]?.name ?? "file",
        })),
      };
      messages.push(msg);

      const outboxItem: OutboxRecord = {
        id: `outbox-${seq++}`,
        tenantId: input.tenantId,
        channel: buildProjectChannelName(input.tenantId, input.projectId),
        eventName: "message.created",
        payloadJson: msg,
        status: "PENDING",
        attempts: 0,
        lastError: null,
        lockedAt: null,
        lockedBy: null,
        nextAttemptAt: new Date(0),
        publishedAt: null,
      };
      outbox.push(outboxItem);

      notifications.push({
        id: `notif-${seq++}`,
        tenantId: input.tenantId,
        recipientUserId: "other-user",
        type: "NEW_CHAT_MESSAGE",
        title: "New project message",
        body: "New message",
        resourceType: "Project",
        resourceId: input.projectId,
        readAt: null,
        createdAt: new Date(),
      });

      return { message: msg, outbox: outboxItem };
    },
    async listNotifications(recipientUserId, tenantId) {
      return notifications.filter(
        (n) => n.recipientUserId === recipientUserId && (!tenantId || n.tenantId === tenantId),
      );
    },
    async markNotificationRead(recipientUserId, tenantId, notificationId) {
      const n = notifications.find(
        (item) =>
          item.id === notificationId &&
          item.recipientUserId === recipientUserId &&
          (!tenantId || item.tenantId === tenantId),
      );
      if (!n) return false;
      n.readAt = new Date();
      return true;
    },
  };

  const outboxRepo: OutboxRepo = {
    async claimDueEvents(limit, now, workerId) {
      const staleThreshold = new Date(now.getTime() - OUTBOX_LOCK_TIMEOUT_MS);
      const claimed: OutboxRecord[] = [];
      for (const e of outbox) {
        if (claimed.length >= limit) break;
        if (e.attempts >= MAX_OUTBOX_ATTEMPTS) continue;
        const isDuePending = e.status === "PENDING" && e.nextAttemptAt.getTime() <= now.getTime();
        const isStaleLock =
          e.status === "PROCESSING" &&
          e.lockedAt !== null &&
          e.lockedAt.getTime() <= staleThreshold.getTime();

        if (isDuePending || isStaleLock) {
          e.status = "PROCESSING";
          e.lockedAt = now;
          e.lockedBy = workerId;
          claimed.push({ ...e });
        }
      }
      return claimed;
    },
    async markPublished(id, publishedAt, workerId) {
      const e = outbox.find((item) => item.id === id && (!workerId || item.lockedBy === workerId));
      if (e) {
        e.status = "PUBLISHED";
        e.publishedAt = publishedAt;
        e.lastError = null;
        e.lockedAt = null;
        e.lockedBy = null;
      }
    },
    async markRetryOrFailed(input) {
      const e = outbox.find(
        (item) => item.id === input.id && (!input.workerId || item.lockedBy === input.workerId),
      );
      if (e) {
        e.attempts = input.attempts;
        e.status = input.status;
        e.lastError = input.lastError;
        e.nextAttemptAt = input.nextAttemptAt;
        e.lockedAt = null;
        e.lockedBy = null;
      }
    },
    async requeueFailedEvents(input) {
      let count = 0;
      for (const e of outbox) {
        if (e.status === "FAILED" && (!input.tenantId || e.tenantId === input.tenantId)) {
          e.status = "PENDING";
          e.attempts = 0;
          e.lastError = null;
          e.lockedAt = null;
          e.lockedBy = null;
          e.nextAttemptAt = input.now;
          count++;
        }
      }
      return count;
    },
    async getSummary(tenantId) {
      const filtered = tenantId ? outbox.filter((e) => e.tenantId === tenantId) : outbox;
      return {
        pending: filtered.filter((e) => e.status === "PENDING").length,
        processing: filtered.filter((e) => e.status === "PROCESSING").length,
        published: filtered.filter((e) => e.status === "PUBLISHED").length,
        failed: filtered.filter((e) => e.status === "FAILED").length,
      };
    },
  };

  return { repo, outboxRepo, messages, notifications, outbox };
}

describe("Ably integration, token auth, outbox & cross-tenant isolation", () => {
  const tenantA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const tenantB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const projA = "11111111-1111-4111-8111-111111111111";
  const projB = "22222222-2222-4222-8222-222222222222";
  const docA = "33333333-3333-4333-8333-333333333331";
  const docB = "33333333-3333-4333-8333-333333333332";
  const fakeAblyKey = "testApp.testKeyId:testSecretValue123456";

  it("uses Ably when ABLY_API_KEY is configured and polling only when unset", () => {
    expect(getRealtimeMode({})).toBe("polling");
    expect(getRealtimeMode({ ABLY_API_KEY: fakeAblyKey })).toBe("ably");
    expect(buildProjectChannelName(tenantA, projA)).toBe(
      `private:tenant:${tenantA}:project:${projA}`,
    );
  });

  it("validates cron secret with timing-safe bearer comparison", () => {
    const secret = "cron-secret-at-least-16-chars";
    expect(verifyOutboxCronSecret(`Bearer ${secret}`, secret)).toBe(true);
    expect(verifyOutboxCronSecret("Bearer wrong", secret)).toBe(false);
    expect(verifyOutboxCronSecret(null, secret)).toBe(false);
    expect(verifyOutboxCronSecret(`Bearer short`, "short")).toBe(false);
  });

  it("issues scoped Ably TokenRequest via official SDK without exposing ABLY_API_KEY", async () => {
    const { repo } = createInMemoryChatAndOutbox({
      projects: {
        [projA]: { tenantId: tenantA, tenantActive: true, assignedEmployees: ["emp-1"] },
      },
      activeMembers: { [tenantA]: ["client-a", "emp-1"] },
      docs: {},
    });

    const { auth } = createAblyServerProviders(fakeAblyKey);
    const clientA = { userId: "client-a", tenantId: tenantA, globalRole: "NONE" as const };

    const sub = await authorizeProjectChatSubscription(clientA, projA, {
      repo,
      env: { ABLY_API_KEY: fakeAblyKey },
      authProvider: auth,
    });

    expect(sub.mode).toBe("ably");
    expect(sub.channel).toBe(`private:tenant:${tenantA}:project:${projA}`);
    expect(sub.tokenRequest).toBeDefined();
    expect(sub.tokenRequest?.keyName).toBe("testApp.testKeyId");
    expect(sub.tokenRequest?.clientId).toBe("client-a");
    expect(sub.tokenRequest?.capability).toBe(
      JSON.stringify({ [`private:tenant:${tenantA}:project:${projA}`]: ["subscribe"] }),
    );
    expect(JSON.stringify(sub)).not.toContain("testSecretValue123456");
  });

  it("blocks cross-tenant, unassigned, and revoked-membership subscriptions", async () => {
    const activeMembers: Record<string, string[]> = {
      [tenantA]: ["client-a", "emp-1"],
      [tenantB]: ["client-b"],
    };
    const { repo } = createInMemoryChatAndOutbox({
      projects: {
        [projA]: { tenantId: tenantA, tenantActive: true, assignedEmployees: ["emp-1"] },
        [projB]: { tenantId: tenantB, tenantActive: true, assignedEmployees: [] },
      },
      activeMembers,
      docs: {
        [docA]: { tenantId: tenantA, name: "brief.pdf", active: true, internal: false },
        [docB]: { tenantId: tenantB, name: "secret-b.pdf", active: true, internal: false },
      },
    });

    const clientA = { userId: "client-a", tenantId: tenantA, globalRole: "NONE" as const };
    const clientB = { userId: "client-b", tenantId: tenantB, globalRole: "NONE" as const };
    const unassignedEmp = { userId: "emp-2", tenantId: tenantA, globalRole: "EMPLOYEE" as const };

    await expect(
      authorizeProjectChatSubscription(clientB, projA, { repo }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(listProjectMessages(clientB, projA, repo)).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      sendProjectMessage(clientB, projA, { body: "Intrude" }, "req-1", { repo }),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      authorizeProjectChatSubscription(unassignedEmp, projA, { repo }),
    ).rejects.toBeInstanceOf(NotFoundError);

    activeMembers[tenantA] = ["emp-1"];
    await expect(
      authorizeProjectChatSubscription(clientA, projA, { repo }),
    ).rejects.toBeInstanceOf(NotFoundError);

    const emp1 = { userId: "emp-1", tenantId: tenantA, globalRole: "EMPLOYEE" as const };
    await expect(
      sendProjectMessage(emp1, projA, { body: "Leak", attachmentDocumentIds: [docB] }, "req-2", {
        repo,
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it("persists messages before Ably publish, prevents concurrent duplicate processing, respects nextAttemptAt, and recovers FAILED events", async () => {
    const { repo, outboxRepo, messages, outbox, notifications } = createInMemoryChatAndOutbox({
      projects: {
        [projA]: { tenantId: tenantA, tenantActive: true, assignedEmployees: ["emp-1"] },
      },
      activeMembers: { [tenantA]: ["client-a", "emp-1"] },
      docs: {
        [docA]: { tenantId: tenantA, name: "brief.pdf", active: true, internal: false },
      },
    });

    const clientA = { userId: "client-a", tenantId: tenantA, globalRole: "NONE" as const };
    let shouldFail = true;
    const publishedPayloads: Array<{ channel: string; eventName: string; messageId?: string }> = [];

    const flakyPublisher: AblyPublishProvider = {
      async publish(channel, eventName, _payload, messageId) {
        if (shouldFail) {
          throw new Error("Ably 503 Service Unavailable");
        }
        publishedPayloads.push({ channel, eventName, messageId });
      },
    };

    const sent = await sendProjectMessage(
      clientA,
      projA,
      { body: "Persist before publish!", attachmentDocumentIds: [docA] },
      "req-1",
      {
        repo,
        outboxRepo,
        publisher: flakyPublisher,
        env: { ABLY_API_KEY: fakeAblyKey },
      },
    );

    expect(messages).toHaveLength(1);
    expect(sent.body).toBe("Persist before publish!");
    expect(outbox[0]?.status).toBe("PENDING");
    expect(outbox[0]?.attempts).toBe(1);

    // Future nextAttemptAt is NOT claimed prematurely
    const earlyRun = await retryPendingOutboxEvents({
      outboxRepo,
      publisher: flakyPublisher,
      now: new Date(Date.now() - 1000),
      env: { ABLY_API_KEY: fakeAblyKey },
    });
    expect(earlyRun.processed).toBe(0);

    // Make due and run TWO concurrent workers: event must be published at most once
    outbox[0]!.nextAttemptAt = new Date(0);
    shouldFail = false;

    const [w1, w2] = await Promise.all([
      retryPendingOutboxEvents({
        workerId: "worker-1",
        outboxRepo,
        publisher: flakyPublisher,
        env: { ABLY_API_KEY: fakeAblyKey },
      }),
      retryPendingOutboxEvents({
        workerId: "worker-2",
        outboxRepo,
        publisher: flakyPublisher,
        env: { ABLY_API_KEY: fakeAblyKey },
      }),
    ]);

    expect(w1.delivered + w2.delivered).toBe(1);
    expect(publishedPayloads).toHaveLength(1);
    expect(publishedPayloads[0]?.messageId).toBe(outbox[0]?.id);
    expect(outbox[0]?.status).toBe("PUBLISHED");

    // Stale lock from a crashed worker (> 2 min old) is reclaimed automatically
    outbox[0]!.status = "PROCESSING";
    outbox[0]!.lockedAt = new Date(Date.now() - OUTBOX_LOCK_TIMEOUT_MS - 5000);
    outbox[0]!.lockedBy = "crashed-worker";
    const reclaimed = await retryPendingOutboxEvents({
      workerId: "recovery-worker",
      outboxRepo,
      publisher: flakyPublisher,
      env: { ABLY_API_KEY: fakeAblyKey },
    });
    expect(reclaimed.delivered).toBe(1);
    expect(outbox[0]?.status).toBe("PUBLISHED");

    // Exhaust retries -> FAILED, then admin requeues and recovers without losing persisted message
    outbox[0]!.status = "PENDING";
    outbox[0]!.attempts = MAX_OUTBOX_ATTEMPTS - 1;
    outbox[0]!.nextAttemptAt = new Date(0);
    shouldFail = true;

    await retryPendingOutboxEvents({
      outboxRepo,
      publisher: flakyPublisher,
      env: { ABLY_API_KEY: fakeAblyKey },
    });
    expect(outbox[0]?.status).toBe("FAILED");
    expect((await outboxRepo.getSummary(tenantA)).failed).toBe(1);

    const requeued = await requeueFailedOutboxEvents({ tenantId: tenantA, outboxRepo });
    expect(requeued.requeuedCount).toBe(1);

    shouldFail = false;
    const recovered = await retryPendingOutboxEvents({
      outboxRepo,
      publisher: flakyPublisher,
      env: { ABLY_API_KEY: fakeAblyKey },
    });
    expect(recovered.delivered).toBe(1);
    expect(outbox[0]?.status).toBe("PUBLISHED");
    expect(messages).toHaveLength(1);

    const notifId = notifications[0]!.id;
    await expect(
      markUserNotificationRead("wrong-user", tenantA, notifId, repo),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
