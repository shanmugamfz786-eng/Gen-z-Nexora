import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface EmailSendResult {
  delivered: boolean;
  providerMessageId?: string;
  errorMessage?: string;
}

export interface EmailProvider {
  sendInvitationEmail(input: {
    to: string;
    contactPerson: string;
    companyName: string;
    invitationUrl: string;
    expiresAt: Date;
  }): Promise<EmailSendResult>;
  sendPasswordResetEmail?(input: {
    to: string;
    name: string;
    resetUrl: string;
    expiresAt: Date;
  }): Promise<EmailSendResult>;
}

/**
 * Builds an invitation URL from the trusted configured APP_BASE_URL and
 * validated tenant slug. Never uses the request Host header.
 */
export function buildInvitationUrl(tenantSlug: string, rawToken: string): string {
  const env = getEnv();
  const base = new URL(env.APP_BASE_URL);
  base.hostname = `${tenantSlug}.${base.hostname}`;
  base.pathname = "/accept-invitation";
  base.searchParams.set("token", rawToken);
  return base.toString();
}

export function buildPasswordResetUrl(rawToken: string, tenantSlug?: string | null): string {
  const env = getEnv();
  const base = new URL(env.APP_BASE_URL);
  if (tenantSlug) {
    base.hostname = `${tenantSlug}.${base.hostname}`;
  }
  base.pathname = "/reset-password";
  base.searchParams.set("token", rawToken);
  return base.toString();
}

export const resendEmailProvider: EmailProvider = {
  async sendInvitationEmail(input): Promise<EmailSendResult> {
    const env = getEnv();
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
      logger.warn("Resend email provider is not configured; invitation left pending", {
        recipientEmail: input.to,
      });
      return {
        delivered: false,
        errorMessage: "Email provider is not configured",
      };
    }

    const html = `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #111116;">
        <h2 style="margin-bottom: 12px;">Welcome to Gen Z Neural-X Client Portal</h2>
        <p>Hello ${escapeHtml(input.contactPerson)},</p>
        <p>Your workspace for <strong>${escapeHtml(input.companyName)}</strong> is ready. Use the secure link below to set your password and complete your company profile:</p>
        <p style="margin: 24px 0;">
          <a href="${escapeHtml(input.invitationUrl)}" style="background: #4935E8; color: #FFFFFF; padding: 12px 20px; border-radius: 8px; text-decoration: none; display: inline-block; font-weight: 600;">
            Accept Invitation
          </a>
        </p>
        <p style="font-size: 13px; color: #686875;">
          This single-use link expires on ${input.expiresAt.toUTCString()}. If you did not expect this invitation, you can safely ignore this email.
        </p>
      </div>
    `;

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to: [input.to],
          subject: `You're invited to ${input.companyName} Portal — Gen Z Neural-X`,
          html,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        const bodyText = await response.text().catch(() => "");
        return {
          delivered: false,
          errorMessage: `Email provider returned HTTP ${response.status}: ${bodyText.slice(0, 200)}`,
        };
      }

      const data = (await response.json()) as { id?: string };
      return {
        delivered: true,
        providerMessageId: data.id,
      };
    } catch (error) {
      return {
        delivered: false,
        errorMessage: error instanceof Error ? error.message.slice(0, 250) : "Email request failed",
      };
    }
  },

  async sendPasswordResetEmail(input): Promise<EmailSendResult> {
    const env = getEnv();
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
      logger.warn("Resend email provider is not configured; password reset email skipped", {
        recipientEmail: input.to,
      });
      return {
        delivered: false,
        errorMessage: "Email provider is not configured",
      };
    }

    const html = `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #10143B;">
        <h2 style="margin-bottom: 12px;">Reset Your Nexora Password</h2>
        <p>Hello ${escapeHtml(input.name)},</p>
        <p>We received a request to reset your password. Use the single-use link below to choose a new password:</p>
        <p style="margin: 24px 0;">
          <a href="${escapeHtml(input.resetUrl)}" style="background: #5425E8; color: #FFFFFF; padding: 12px 20px; border-radius: 8px; text-decoration: none; display: inline-block; font-weight: 600;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #525466;">
          This link expires on ${input.expiresAt.toUTCString()}. If you did not request a reset, you can safely ignore this email.
        </p>
      </div>
    `;

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to: [input.to],
          subject: "Password Reset — Nexora by Gen Z Neural-X",
          html,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return {
          delivered: false,
          errorMessage: `Email provider returned HTTP ${response.status}`,
        };
      }
      const data = (await response.json()) as { id?: string };
      return { delivered: true, providerMessageId: data.id };
    } catch (error) {
      return {
        delivered: false,
        errorMessage: error instanceof Error ? error.message.slice(0, 250) : "Email request failed",
      };
    }
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
