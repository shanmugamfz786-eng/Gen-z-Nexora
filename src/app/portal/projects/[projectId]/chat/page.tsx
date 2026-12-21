"use client";

import type Ably from "ably";
import { BaseRealtime, FetchRequest, WebSocketTransport } from "ably/modular";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

interface ChatMessage {
  id: string;
  senderName: string;
  body: string;
  createdAt: string;
  attachments: Array<{ documentId: string; name: string }>;
}

interface ChatAuthResponse {
  subscription: {
    mode: "ably" | "polling";
    channel: string;
    pollIntervalMs: number;
    tokenRequest?: Ably.TokenRequest;
  };
}

export default function ProjectChatPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [transportLabel, setTransportLabel] = useState<string>("connecting");
  const [usePollingFallback, setUsePollingFallback] = useState<boolean>(false);
  const [pollMs, setPollMs] = useState<number>(4000);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hadDisconnectRef = useRef(false);

  const mergeMessage = useCallback((incoming: ChatMessage) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === incoming.id)) {
        return prev;
      }
      return [...prev, incoming];
    });
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/portal/projects/${projectId}/messages`);
      if (!res.ok) {
        setError("Unable to load project chat.");
        return;
      }
      const data = (await res.json()) as { messages: ChatMessage[] };
      setMessages(data.messages);
    } catch {
      setError("Network error loading messages.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    let active = true;
    let ablyClient: BaseRealtime | null = null;

    async function initRealtime() {
      await loadMessages();
      if (!active) return;

      const authRes = await fetch(`/api/portal/projects/${projectId}/chat-auth`, {
        method: "POST",
      });
      if (!authRes.ok) {
        if (active) {
          setTransportLabel("polling (fallback)");
          setUsePollingFallback(true);
        }
        return;
      }

      const authData = (await authRes.json()) as ChatAuthResponse;
      const { subscription } = authData;
      if (!active) return;

      setPollMs(subscription.pollIntervalMs);

      if (subscription.mode !== "ably" || !subscription.tokenRequest) {
        setTransportLabel("polling (fallback)");
        setUsePollingFallback(true);
        return;
      }

      ablyClient = new BaseRealtime({
        plugins: { WebSocketTransport, FetchRequest },
        authCallback: async (_tokenParams, callback) => {
          try {
            const res = await fetch(`/api/portal/projects/${projectId}/chat-auth`, {
              method: "POST",
            });
            if (!res.ok) {
              callback(`Auth failed with HTTP ${res.status}`, null);
              return;
            }
            const refreshed = (await res.json()) as ChatAuthResponse;
            if (!refreshed.subscription.tokenRequest) {
              callback("Missing Ably token request", null);
              return;
            }
            callback(null, refreshed.subscription.tokenRequest);
          } catch (err) {
            callback(err instanceof Error ? err.message : "Ably auth error", null);
          }
        },
      });

      ablyClient.connection.on((stateChange) => {
        if (!active) return;
        const state = stateChange.current;
        if (state === "connected") {
          setTransportLabel("ably (connected)");
          setUsePollingFallback(false);
          if (hadDisconnectRef.current) {
            hadDisconnectRef.current = false;
            void loadMessages();
          }
        } else if (state === "disconnected" || state === "connecting") {
          hadDisconnectRef.current = true;
          setTransportLabel(`ably (${state})`);
        } else if (state === "suspended" || state === "failed") {
          hadDisconnectRef.current = true;
          setTransportLabel(`polling (ably ${state})`);
          setUsePollingFallback(true);
        }
      });

      const channel = ablyClient.channels.get(subscription.channel);
      await channel.subscribe("message.created", (msg) => {
        if (!active || !msg.data) return;
        mergeMessage(msg.data as ChatMessage);
      });
    }

    void initRealtime();

    return () => {
      active = false;
      if (ablyClient) {
        ablyClient.close();
      }
    };
  }, [projectId, loadMessages, mergeMessage]);

  useEffect(() => {
    if (!usePollingFallback) return;
    const timer = setInterval(() => {
      void loadMessages();
    }, pollMs);
    return () => clearInterval(timer);
  }, [usePollingFallback, pollMs, loadMessages]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/portal/projects/${projectId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(data?.error?.message ?? "Failed to send message.");
        return;
      }
      const created = (await res.json()) as { message?: ChatMessage };
      if (created.message) {
        mergeMessage(created.message);
      }
      setBody("");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F5FA] px-6 py-10 text-[#111116]">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Link
              href={`/portal/projects/${projectId}`}
              className="text-sm font-medium text-[#4935E8] hover:underline"
            >
              &larr; Back to Project
            </Link>
            <h1 className="mt-1 text-2xl font-semibold">Project Chat</h1>
          </div>
          <span className="rounded-full border border-[#E6E6EF] bg-white px-3 py-1 text-xs text-[#686875]">
            Transport: {transportLabel}
          </span>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-[#C03945]/30 bg-[#C03945]/10 px-4 py-3 text-sm text-[#C03945]"
          >
            {error}
          </div>
        ) : null}

        <div className="flex h-[420px] flex-col rounded-2xl border border-[#E6E6EF] bg-white">
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {loading ? (
              <div className="text-center text-sm text-[#686875]">Loading messages...</div>
            ) : messages.length === 0 ? (
              <div className="text-center text-sm text-[#686875]">
                No messages yet. Start the project conversation below.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="rounded-xl border border-[#E6E6EF] bg-[#F5F5FA] p-3.5">
                  <div className="flex items-center justify-between text-xs text-[#686875]">
                    <span className="font-semibold text-[#111116]">{m.senderName}</span>
                    <span>{new Date(m.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{m.body}</p>
                  {m.attachments.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {m.attachments.map((a) => (
                        <span
                          key={a.documentId}
                          className="rounded bg-white px-2 py-0.5 text-xs text-[#4935E8]"
                        >
                          {a.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSend} className="flex gap-2 border-t border-[#E6E6EF] p-4">
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 rounded-lg border border-[#E6E6EF] px-3.5 py-2 text-sm focus:border-[#4935E8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !body.trim()}
              className="rounded-lg bg-[#4935E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#315BFF] disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
