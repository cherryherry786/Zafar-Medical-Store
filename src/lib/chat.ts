export type ChatLang = "en" | "ur" | "roman-ur";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatResponsePayload {
  reply: string;
  language: ChatLang;
  handoff: {
    required: boolean;
    reason: string | null;
    whatsappUrl: string | null;
  };
  meta: {
    model: string;
    toolCalls: number;
    logId: string | null;
  };
}

export class ChatApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "ChatApiError";
    this.code = code;
    this.status = status;
  }
}

export async function getChatSession(
  turnstileToken: string
): Promise<{ sessionToken: string; expiresAt: string }> {
  const res = await fetch("/api/chat/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ turnstileToken }),
  });
  const data = (await res.json()) as {
    sessionToken?: string;
    expiresAt?: string;
    error?: { code: string; message: string };
  };
  if (!res.ok || !data.sessionToken) {
    throw new ChatApiError(
      data.error?.code || "TURNSTILE_FAILED",
      data.error?.message || "Could not start chat session.",
      res.status
    );
  }
  return {
    sessionToken: data.sessionToken,
    expiresAt: data.expiresAt || "",
  };
}

export async function sendChat(
  messages: ChatTurn[],
  sessionToken?: string | null,
  signal?: AbortSignal
): Promise<ChatResponsePayload> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (sessionToken) {
    headers["X-Chat-Session"] = sessionToken;
  }

  const res = await fetch("/api/chat", {
    method: "POST",
    headers,
    body: JSON.stringify({ messages }),
    signal,
  });

  const data = (await res.json()) as
    | ChatResponsePayload
    | { error?: { code?: string; message?: string } };

  if (!res.ok) {
    const errObj = (data as { error?: { code?: string; message?: string } }).error;
    throw new ChatApiError(
      errObj?.code || "INTERNAL_ERROR",
      errObj?.message || "Unable to reach Zafar Assistant.",
      res.status
    );
  }

  return data as ChatResponsePayload;
}
