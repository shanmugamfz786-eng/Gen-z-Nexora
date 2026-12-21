import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as realtime from "@/modules/chat/realtime";
import { GET, POST } from "@/app/api/internal/outbox/retry/route";

describe("GET /api/internal/outbox/retry (Vercel Cron)", () => {
  const validSecret = "vercel-cron-secret-1234567890";

  beforeEach(() => {
    process.env.CRON_SECRET = validSecret;
  });

  afterEach(() => {
    delete process.env.CRON_SECRET;
    vi.restoreAllMocks();
  });

  it("rejects requests with missing Authorization header", async () => {
    const req = new NextRequest("https://portal.genzneuralx.com/api/internal/outbox/retry", {
      method: "GET",
    });
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("rejects requests with invalid CRON_SECRET", async () => {
    const req = new NextRequest("https://portal.genzneuralx.com/api/internal/outbox/retry", {
      method: "GET",
      headers: { authorization: "Bearer wrong-secret-1234567890" },
    });
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("rejects requests when server CRON_SECRET is unset", async () => {
    delete process.env.CRON_SECRET;
    const req = new NextRequest("https://portal.genzneuralx.com/api/internal/outbox/retry", {
      method: "GET",
      headers: { authorization: `Bearer ${validSecret}` },
    });
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("executes outbox retry on GET with valid CRON_SECRET", async () => {
    const spy = vi.spyOn(realtime, "retryPendingOutboxEvents").mockResolvedValue({
      workerId: "worker-test",
      processed: 2,
      delivered: 2,
      failed: 0,
    });

    const req = new NextRequest("https://portal.genzneuralx.com/api/internal/outbox/retry", {
      method: "GET",
      headers: { authorization: `Bearer ${validSecret}` },
    });
    const res = await GET(req);
    const body = (await res.json()) as {
      ok: boolean;
      processed: number;
      delivered: number;
      failed: number;
    };

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.processed).toBe(2);
    expect(body.delivered).toBe(2);
    expect(spy).toHaveBeenCalledWith({ limit: 50 });
  });

  it("also supports POST with valid CRON_SECRET", async () => {
    vi.spyOn(realtime, "retryPendingOutboxEvents").mockResolvedValue({
      workerId: "worker-test",
      processed: 0,
      delivered: 0,
      failed: 0,
    });

    const req = new NextRequest("https://portal.genzneuralx.com/api/internal/outbox/retry", {
      method: "POST",
      headers: { authorization: `Bearer ${validSecret}` },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
  });
});
