import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetEnvCacheForTests } from "@/lib/env";
import { ConflictError } from "@/lib/errors";
import { hashToken, verifyPassword } from "@/modules/auth/crypto";
import type { EmailProvider } from "@/modules/email/service";
import {
  type PasswordResetRepo,
  requestPasswordReset,
  resetPasswordWithToken,
} from "@/modules/auth/password-reset";

describe("password reset service", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://user:pass@localhost:3306/nexora";
    process.env.AUTH_SECRET = "test-auth-secret-32-chars-minimum!!";
    process.env.APP_BASE_DOMAIN = "lvh.me:3000";
    process.env.APP_BASE_URL = "http://lvh.me:3000";
    resetEnvCacheForTests();
  });

  it("returns generic ok without leaking unknown email", async () => {
    const createResetToken = vi.fn();
    const sendPasswordResetEmail = vi.fn();
    const repo: PasswordResetRepo = {
      findActiveUserForReset: vi.fn(async () => null),
      createResetToken,
      consumeTokenAndResetPassword: vi.fn(),
    };
    const emailProvider: EmailProvider = {
      sendInvitationEmail: vi.fn(),
      sendPasswordResetEmail,
    };

    const result = await requestPasswordReset(
      { email: "unknown@example.com" },
      {
        tenantId: null,
        tenantSlug: null,
        requestId: "req-1",
        repo,
        emailProvider,
      },
    );

    expect(result.ok).toBe(true);
    expect(createResetToken).not.toHaveBeenCalled();
    expect(sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it("stores hashed token and sends reset link with tenant subdomain", async () => {
    let savedTokenHash = "";
    let sentResetUrl = "";
    const repo: PasswordResetRepo = {
      findActiveUserForReset: vi.fn(async () => ({
        id: "user-1",
        name: "Alice",
        email: "alice@acme.com",
      })),
      createResetToken: vi.fn(async (input) => {
        savedTokenHash = input.tokenHash;
        return { id: "prt-1" };
      }),
      consumeTokenAndResetPassword: vi.fn(),
    };
    const emailProvider: EmailProvider = {
      sendInvitationEmail: vi.fn(),
      sendPasswordResetEmail: vi.fn(async (input) => {
        sentResetUrl = input.resetUrl;
        return { delivered: true, providerMessageId: "mock-msg-1" };
      }),
    };

    const result = await requestPasswordReset(
      { email: "Alice@Acme.com" },
      {
        tenantId: "tenant-1",
        tenantSlug: "acme",
        requestId: "req-2",
        repo,
        emailProvider,
      },
    );

    expect(result.ok).toBe(true);
    expect(savedTokenHash).toMatch(/^[a-f0-9]{64}$/);

    const parsed = new URL(sentResetUrl);
    expect(parsed.origin).toBe("http://acme.lvh.me:3000");
    expect(parsed.pathname).toBe("/reset-password");
    const rawToken = parsed.searchParams.get("token");
    expect(rawToken).toBeTruthy();
    expect(hashToken(rawToken!)).toBe(savedTokenHash);
  });

  it("consumes token atomically and hashes the new password", async () => {
    let storedPasswordHash = "";
    const rawToken = "valid-raw-reset-token-123";
    const expectedHash = hashToken(rawToken);
    let consumed = false;

    const repo: PasswordResetRepo = {
      findActiveUserForReset: vi.fn(),
      createResetToken: vi.fn(),
      consumeTokenAndResetPassword: vi.fn(async (input) => {
        if (consumed || input.tokenHash !== expectedHash) {
          return false;
        }
        consumed = true;
        storedPasswordHash = input.passwordHash;
        return true;
      }),
    };

    const first = await resetPasswordWithToken(
      {
        token: rawToken,
        password: "NewStrongPassword!123",
      },
      { requestId: "req-3", repo },
    );

    expect(first).toEqual({ ok: true });
    expect(storedPasswordHash).not.toBe("NewStrongPassword!123");
    expect(await verifyPassword("NewStrongPassword!123", storedPasswordHash)).toBe(
      true,
    );
    expect(
      await verifyPassword("WrongPassword!123", storedPasswordHash),
    ).toBe(false);

    await expect(
      resetPasswordWithToken(
        {
          token: rawToken,
          password: "AnotherPassword!123",
        },
        { requestId: "req-4", repo },
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  }, 30000);
});
