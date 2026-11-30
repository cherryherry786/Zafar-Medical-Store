import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CHAT_MAX_CHARS,
  CHAT_MAX_MESSAGES,
  STORAGE_KEYS,
} from "../config/constants";
import {
  ChatApiError,
  getChatSession,
  sendChat,
  type ChatTurn,
} from "../lib/chat";

export interface UiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  handoffWhatsappUrl?: string | null;
  isError?: boolean;
  retryText?: string;
}

function loadChatHistory(): UiChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.CHAT);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useChat() {
  const { t, i18n } = useTranslation();
  const [messages, setMessages] = useState<UiChatMessage[]>(loadChatHistory);
  const [isSending, setIsSending] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(STORAGE_KEYS.CHAT, JSON.stringify(messages));
    }
  }, [messages]);

  const abortPending = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSending(false);
  }, []);

  const clearChat = useCallback(() => {
    abortPending();
    setMessages([]);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(STORAGE_KEYS.CHAT);
    }
  }, [abortPending]);

  const ensureSession = useCallback(async (): Promise<string | null> => {
    const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as
      | string
      | undefined;
    if (!siteKey) return sessionToken;
    if (sessionToken) return sessionToken;

    // When Turnstile is configured, obtain an invisible token if window.turnstile exists
    try {
      const w = window as unknown as {
        turnstile?: {
          execute?: (el: string, opts: { sitekey: string }) => Promise<string>;
        };
      };
      if (w.turnstile?.execute) {
        const turnstileToken = await w.turnstile.execute("#zms-turnstile-box", {
          sitekey: siteKey,
        });
        const sess = await getChatSession(turnstileToken);
        setSessionToken(sess.sessionToken);
        return sess.sessionToken;
      }
    } catch {
      // Fallback without crashing
    }
    return null;
  }, [sessionToken]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim().slice(0, CHAT_MAX_CHARS);
      if (!trimmed || isSending) return;

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setMessages((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: "user", content: trimmed },
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content: t("chat.errorOffline"),
            isError: true,
            retryText: trimmed,
          },
        ]);
        return;
      }

      const userBubble: UiChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: trimmed,
      };
      const nextHistory = [...messages.filter((m) => !m.isError), userBubble];
      setMessages((prev) => [...prev, userBubble]);
      setIsSending(true);

      const turns: ChatTurn[] = nextHistory
        .slice(-CHAT_MAX_MESSAGES)
        .map((m) => ({ role: m.role, content: m.content }));

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        let token = await ensureSession();
        let res;
        try {
          res = await sendChat(turns, token, controller.signal);
        } catch (err) {
          if (err instanceof ChatApiError && err.code === "SESSION_INVALID") {
            setSessionToken(null);
            token = await ensureSession();
            res = await sendChat(turns, token, controller.signal);
          } else {
            throw err;
          }
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: res.reply,
            handoffWhatsappUrl:
              res.handoff.required && res.handoff.whatsappUrl
                ? res.handoff.whatsappUrl
                : null,
          },
        ]);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") {
          return;
        }
        const isRateLimit =
          err instanceof ChatApiError && err.code === "RATE_LIMITED";
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content: isRateLimit
              ? t("chat.errorRateLimit")
              : t("chat.errorGeneric"),
            isError: true,
            retryText: trimmed,
          },
        ]);
      } finally {
        abortRef.current = null;
        setIsSending(false);
      }
    },
    [ensureSession, isSending, messages, t]
  );

  const greetingText = t("chat.greeting");
  const currentLang = i18n.language === "ur" ? "ur" : "en";

  return {
    messages,
    greetingText,
    currentLang,
    isSending,
    sendMessage,
    clearChat,
    abortPending,
  };
}
