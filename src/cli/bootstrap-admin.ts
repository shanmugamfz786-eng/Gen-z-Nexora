import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { authenticator } from "otplib";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { createRequestId } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { encryptSecret, hashPassword } from "@/modules/auth/crypto";
import { recordAuditEvent } from "@/modules/audit/service";

async function main(): Promise<void> {
  const env = getEnv();
  const db = getDb();

  const existingAdmin = await db.user.findFirst({
    where: {
      globalRole: "MASTER_ADMIN",
      status: "ACTIVE",
    },
    select: { id: true },
  });

  if (existingAdmin) {
    console.error("Refusing to run: an active Master Admin already exists.");
    process.exitCode = 1;
    return;
  }

  const email = env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) {
    console.error("BOOTSTRAP_ADMIN_EMAIL must be set in the server environment.");
    process.exitCode = 1;
    return;
  }

  const rl = readline.createInterface({ input, output });
  try {
    const name = (await rl.question("Master Admin full name: ")).trim();
    const password = await rl.question("Master Admin password (min 12 chars): ");
    if (!name || password.length < 12) {
      console.error("Name is required and password must be at least 12 characters.");
      process.exitCode = 1;
      return;
    }

    const passwordHash = await hashPassword(password);
    const totpSecret = authenticator.generateSecret();
    const mfaSecretEncrypted = encryptSecret(totpSecret, env.AUTH_SECRET);
    const requestId = createRequestId();

    const admin = await db.user.create({
      data: {
        name,
        email,
        passwordHash,
        globalRole: "MASTER_ADMIN",
        status: "ACTIVE",
        mfaEnabled: true,
        mfaSecretEncrypted,
      },
      select: { id: true, email: true },
    });

    await recordAuditEvent({
      actorUserId: admin.id,
      action: "MASTER_ADMIN_BOOTSTRAPPED",
      targetType: "User",
      targetId: admin.id,
      requestId,
      metadata: { email: admin.email },
    });

    const otpauthUrl = authenticator.keyuri(admin.email, "Gen Z Neural-X Portal", totpSecret);
    console.log("Master Admin created. Enroll this TOTP URI in your authenticator app now:");
    console.log(otpauthUrl);
    console.log("Remove BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_SETUP_SECRET after setup.");
  } finally {
    rl.close();
    await db.$disconnect();
  }
}

main().catch((err) => {
  logger.error("Bootstrap CLI failed", {
    errorMessage: err instanceof Error ? err.message : String(err),
  });
  process.exitCode = 1;
});
