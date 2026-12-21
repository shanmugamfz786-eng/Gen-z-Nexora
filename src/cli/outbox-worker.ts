import "dotenv/config";
import { getDb } from "@/lib/db";
import { logger } from "@/lib/logger";
import { retryPendingOutboxEvents } from "@/modules/chat/realtime";

const POLL_INTERVAL_MS = 5000;

async function runOnce(): Promise<void> {
  const result = await retryPendingOutboxEvents({ limit: 50 });
  if (result.processed > 0) {
    logger.info("Outbox worker batch completed", result);
  }
}

async function main(): Promise<void> {
  const once = process.argv.includes("--once");

  if (once) {
    await runOnce();
    await getDb().$disconnect();
    return;
  }

  logger.info("Starting Ably outbox retry worker", { pollIntervalMs: POLL_INTERVAL_MS });

  let shuttingDown = false;
  const shutdown = async () => {
    shuttingDown = true;
    await getDb().$disconnect();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  while (!shuttingDown) {
    try {
      await runOnce();
    } catch (error) {
      logger.error("Outbox worker iteration failed", {
        errorMessage: error instanceof Error ? error.message : String(error),
      });
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

main().catch((err) => {
  logger.error("Outbox worker crashed", {
    errorMessage: err instanceof Error ? err.message : String(err),
  });
  process.exitCode = 1;
});
