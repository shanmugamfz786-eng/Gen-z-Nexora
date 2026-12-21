import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import {
  buildProjectChannelName,
  createAuthorizedSubscriptionConfig,
  deliverOutboxEvent,
  type AblyAuthProvider,
  type AblyPublishProvider,
  type OutboxRepo,
  type RealtimeSubscriptionConfig,
} from "@/modules/chat/realtime";

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty").max(4000),
  attachmentDocumentIds: z.array(z.string().uuid()).max(5).default([]),
});

export interface ChatActor {
  userId: string;
  tenantId: string;
  globalRole: "MASTER_ADMIN" | "EMPLOYEE" | "NONE";
}

export interface ChatMessageRecord {
  id: string;
  tenantId: string;
  conversationId: string;
  senderUserId: string;
  senderName: string;
  body: string;
  createdAt: Date;
  attachments: Array<{
    documentId: string;
    name: string;
  }>;
}

export interface NotificationRecord {
  id: string;
  tenantId: string | null;
  recipientUserId: string;
  type: string;
  title: string;
  body: string;
  resourceType: string | null;
  resourceId: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface CreatedMessageWithOutbox {
  message: ChatMessageRecord;
  outbox: {
    id: string;
    channel: string;
    eventName: string;
    payloadJson: unknown;
    attempts: number;
  };
}

export interface ChatRepo {
  verifyProjectAccess(tenantId: string, projectId: string, actor: ChatActor): Promise<boolean>;
  getOrCreateConversation(tenantId: string, projectId: string): Promise<{ id: string }>;
  listMessages(tenantId: string, conversationId: string): Promise<ChatMessageRecord[]>;
  validateAttachments(
    tenantId: string,
    documentIds: string[],
    allowInternal: boolean,
  ): Promise<Array<{ id: string; name: string }>>;
  createMessageAndOutbox(input: {
    tenantId: string;
    projectId: string;
    conversationId: string;
    senderUserId: string;
    body: string;
    attachmentIds: string[];
    requestId: string;
  }): Promise<CreatedMessageWithOutbox>;
  listNotifications(recipientUserId: string, tenantId: string | null): Promise<NotificationRecord[]>;
  markNotificationRead(
    recipientUserId: string,
    tenantId: string | null,
    notificationId: string,
  ): Promise<boolean>;
}

export const prismaChatRepo: ChatRepo = {
  async verifyProjectAccess(tenantId, projectId, actor) {
    const db = getDb();

    const [tenant, user, project] = await Promise.all([
      db.tenant.findUnique({
        where: { id: tenantId },
        select: { id: true, status: true },
      }),
      db.user.findUnique({
        where: { id: actor.userId },
        select: { id: true, status: true },
      }),
      db.project.findFirst({
        where: { id: projectId, tenantId },
        select: { id: true },
      }),
    ]);

    if (!tenant || tenant.status !== "ACTIVE" || !user || user.status !== "ACTIVE" || !project) {
      return false;
    }

    if (actor.globalRole !== "MASTER_ADMIN") {
      const membership = await db.tenantMember.findUnique({
        where: {
          tenantId_userId: { tenantId, userId: actor.userId },
        },
        select: { status: true },
      });
      if (!membership || membership.status !== "ACTIVE") {
        return false;
      }
    }

    if (actor.globalRole === "EMPLOYEE") {
      const member = await db.projectMember.findUnique({
        where: {
          tenantId_projectId_userId: { tenantId, projectId, userId: actor.userId },
        },
        select: { id: true },
      });
      return Boolean(member);
    }

    return true;
  },

  async getOrCreateConversation(tenantId, projectId) {
    const db = getDb();
    return db.conversation.upsert({
      where: {
        tenantId_projectId: { tenantId, projectId },
      },
      create: { tenantId, projectId },
      update: {},
      select: { id: true },
    });
  },

  async listMessages(tenantId, conversationId) {
    const db = getDb();
    const rows = await db.message.findMany({
      where: {
        tenantId,
        conversationId,
        deletedAt: null,
      },
      orderBy: { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        tenantId: true,
        conversationId: true,
        senderUserId: true,
        body: true,
        createdAt: true,
        sender: { select: { name: true } },
        attachments: {
          select: {
            documentId: true,
            document: { select: { name: true } },
          },
        },
      },
    });

    return rows.map((r) => ({
      id: r.id,
      tenantId: r.tenantId,
      conversationId: r.conversationId,
      senderUserId: r.senderUserId,
      senderName: r.sender.name,
      body: r.body,
      createdAt: r.createdAt,
      attachments: r.attachments.map((a) => ({
        documentId: a.documentId,
        name: a.document.name,
      })),
    }));
  },

  async validateAttachments(tenantId, documentIds, allowInternal) {
    if (documentIds.length === 0) return [];
    const db = getDb();
    return db.document.findMany({
      where: {
        id: { in: documentIds },
        tenantId,
        status: "ACTIVE",
        ...(allowInternal ? {} : { visibility: "CLIENT_AND_TEAM" }),
      },
      select: { id: true, name: true },
    });
  },

  async createMessageAndOutbox(input) {
    const db = getDb();
    return db.$transaction(async (tx) => {
      const msg = await tx.message.create({
        data: {
          tenantId: input.tenantId,
          conversationId: input.conversationId,
          senderUserId: input.senderUserId,
          body: input.body,
          attachments: {
            create: input.attachmentIds.map((documentId) => ({
              tenantId: input.tenantId,
              documentId,
            })),
          },
        },
        select: {
          id: true,
          tenantId: true,
          conversationId: true,
          senderUserId: true,
          body: true,
          createdAt: true,
          sender: { select: { name: true } },
          attachments: {
            select: {
              documentId: true,
              document: { select: { name: true } },
            },
          },
        },
      });

      const formattedMessage: ChatMessageRecord = {
        id: msg.id,
        tenantId: msg.tenantId,
        conversationId: msg.conversationId,
        senderUserId: msg.senderUserId,
        senderName: msg.sender.name,
        body: msg.body,
        createdAt: msg.createdAt,
        attachments: msg.attachments.map((a) => ({
          documentId: a.documentId,
          name: a.document.name,
        })),
      };

      const channel = buildProjectChannelName(input.tenantId, input.projectId);
      const eventName = "message.created";
      const payloadJson = {
        id: formattedMessage.id,
        tenantId: formattedMessage.tenantId,
        conversationId: formattedMessage.conversationId,
        senderUserId: formattedMessage.senderUserId,
        senderName: formattedMessage.senderName,
        body: formattedMessage.body,
        createdAt: formattedMessage.createdAt.toISOString(),
        attachments: formattedMessage.attachments,
      };

      const outbox = await tx.realtimeOutbox.create({
        data: {
          tenantId: input.tenantId,
          channel,
          eventName,
          payloadJson: payloadJson as Prisma.InputJsonValue,
          status: "PENDING",
          attempts: 0,
        },
        select: {
          id: true,
          channel: true,
          eventName: true,
          payloadJson: true,
          attempts: true,
        },
      });

      const members = await tx.tenantMember.findMany({
        where: {
          tenantId: input.tenantId,
          status: "ACTIVE",
          userId: { not: input.senderUserId },
        },
        select: { userId: true },
      });

      if (members.length > 0) {
        await tx.notification.createMany({
          data: members.map((m) => ({
            tenantId: input.tenantId,
            recipientUserId: m.userId,
            type: "NEW_CHAT_MESSAGE",
            title: "New project message",
            body: `${msg.sender.name} sent a message in project chat.`,
            resourceType: "Project",
            resourceId: input.projectId,
          })),
        });
      }

      await tx.auditLog.create({
        data: {
          tenantId: input.tenantId,
          actorUserId: input.senderUserId,
          action: "CHAT_MESSAGE_SENT",
          targetType: "Message",
          targetId: msg.id,
          requestId: input.requestId,
        },
      });

      return { message: formattedMessage, outbox };
    });
  },

  async listNotifications(recipientUserId, tenantId) {
    const db = getDb();
    return db.notification.findMany({
      where: {
        recipientUserId,
        ...(tenantId ? { tenantId } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
  },

  async markNotificationRead(recipientUserId, tenantId, notificationId) {
    const db = getDb();
    const res = await db.notification.updateMany({
      where: {
        id: notificationId,
        recipientUserId,
        ...(tenantId ? { tenantId } : {}),
        readAt: null,
      },
      data: { readAt: new Date() },
    });
    return res.count > 0;
  },
};

export async function authorizeProjectChatSubscription(
  actor: ChatActor,
  projectId: string,
  options: {
    repo?: ChatRepo;
    env?: Record<string, string | undefined>;
    authProvider?: AblyAuthProvider;
  } = {},
): Promise<RealtimeSubscriptionConfig> {
  const repo = options.repo ?? prismaChatRepo;
  const allowed = await repo.verifyProjectAccess(actor.tenantId, projectId, actor);
  if (!allowed) {
    throw new NotFoundError("Project conversation not found", "CONVERSATION_NOT_FOUND");
  }
  return createAuthorizedSubscriptionConfig(
    {
      userId: actor.userId,
      tenantId: actor.tenantId,
      projectId,
    },
    {
      env: options.env,
      authProvider: options.authProvider,
    },
  );
}

export async function listProjectMessages(
  actor: ChatActor,
  projectId: string,
  repo: ChatRepo = prismaChatRepo,
): Promise<{ conversationId: string; messages: ChatMessageRecord[] }> {
  const allowed = await repo.verifyProjectAccess(actor.tenantId, projectId, actor);
  if (!allowed) {
    throw new NotFoundError("Project conversation not found", "CONVERSATION_NOT_FOUND");
  }

  const conversation = await repo.getOrCreateConversation(actor.tenantId, projectId);
  const messages = await repo.listMessages(actor.tenantId, conversation.id);
  return { conversationId: conversation.id, messages };
}

export async function sendProjectMessage(
  actor: ChatActor,
  projectId: string,
  rawInput: unknown,
  requestId: string,
  options: {
    repo?: ChatRepo;
    publisher?: AblyPublishProvider;
    outboxRepo?: OutboxRepo;
    env?: Record<string, string | undefined>;
  } = {},
): Promise<ChatMessageRecord> {
  const repo = options.repo ?? prismaChatRepo;
  const allowed = await repo.verifyProjectAccess(actor.tenantId, projectId, actor);
  if (!allowed) {
    throw new NotFoundError("Project conversation not found", "CONVERSATION_NOT_FOUND");
  }

  const input = sendMessageSchema.parse(rawInput);
  const allowInternal = actor.globalRole !== "NONE";
  const validDocs = await repo.validateAttachments(
    actor.tenantId,
    input.attachmentDocumentIds,
    allowInternal,
  );

  if (validDocs.length !== input.attachmentDocumentIds.length) {
    throw new BadRequestError(
      "One or more attachments are invalid, quarantined, or not accessible",
      "INVALID_ATTACHMENT",
    );
  }

  const conversation = await repo.getOrCreateConversation(actor.tenantId, projectId);
  const created = await repo.createMessageAndOutbox({
    tenantId: actor.tenantId,
    projectId,
    conversationId: conversation.id,
    senderUserId: actor.userId,
    body: input.body,
    attachmentIds: validDocs.map((d) => d.id),
    requestId,
  });

  // Persist-first, then publish to Ably via reliable outbox
  await deliverOutboxEvent(created.outbox, {
    publisher: options.publisher,
    outboxRepo: options.outboxRepo,
    env: options.env,
  });

  return created.message;
}

export async function getUserNotifications(
  userId: string,
  tenantId: string | null,
  repo: ChatRepo = prismaChatRepo,
): Promise<NotificationRecord[]> {
  return repo.listNotifications(userId, tenantId);
}

export async function markUserNotificationRead(
  userId: string,
  tenantId: string | null,
  notificationId: string,
  repo: ChatRepo = prismaChatRepo,
): Promise<void> {
  const updated = await repo.markNotificationRead(userId, tenantId, notificationId);
  if (!updated) {
    throw new NotFoundError("Notification not found", "NOTIFICATION_NOT_FOUND");
  }
}
