import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useChat } from "../../hooks/useChat";
import { ChatInput } from "./ChatInput";
import { ChatMessageBubble } from "./ChatMessageBubble";
import { ChatQuickReplies } from "./ChatQuickReplies";

interface ChatPanelProps {
  open: boolean;
  onClose: () => void;
  launcherRef: React.RefObject<HTMLButtonElement | null>;
}

export default function ChatPanel({
  open,
  onClose,
  launcherRef,
}: ChatPanelProps) {
  const { t } = useTranslation();
  const {
    messages,
    greetingText,
    isSending,
    sendMessage,
    clearChat,
    abortPending,
  } = useChat();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      closeBtnRef.current?.focus();
    } else {
      abortPending();
      launcherRef.current?.focus();
    }
  }, [open, abortPending, launcherRef]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  useEffect(() => {
    const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as
      | string
      | undefined;
    if (!open || !siteKey) return;
    if (document.getElementById("zms-turnstile-script")) return;
    const script = document.createElement("script");
    script.id = "zms-turnstile-script";
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    document.head.appendChild(script);
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("chat.title")}
      className="fixed inset-0 md:inset-auto md:bottom-24 md:end-6 z-50 md:w-[380px] md:h-[560px] md:max-h-[calc(100vh-120px)] bg-white md:rounded-[12px] md:border md:border-[#D8E5DE] shadow-[0_8px_24px_rgba(20,38,31,0.16)] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="bg-[#0B5D43] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-8 w-8 rounded-[8px] bg-[#12805C] flex items-center justify-center shrink-0">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold truncate">{t("chat.title")}</h2>
            <p className="text-[11px] text-white/80">{t("chat.badge")}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Chat options"
            className="h-8 w-8 rounded-[8px] flex items-center justify-center hover:bg-white/10"
          >
            <span className="material-symbols-outlined text-[20px]">
              more_vert
            </span>
          </button>
          {menuOpen && (
            <div className="absolute top-10 end-8 bg-white text-[#14261F] border border-[#D8E5DE] rounded-[10px] shadow-md py-1 min-w-[140px] z-10">
              <button
                type="button"
                onClick={() => {
                  clearChat();
                  setMenuOpen(false);
                }}
                className="w-full text-start px-3.5 py-2 text-xs font-medium hover:bg-[#E6F4EE]"
              >
                {t("chat.clear")}
              </button>
            </div>
          )}
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={t("chat.close")}
            className="h-8 w-8 rounded-[8px] flex items-center justify-center hover:bg-white/10"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
      </div>

      {/* Notice */}
      <div className="bg-[#F6F9F7] border-b border-[#D8E5DE] px-4 py-2 text-xs text-[#5E7068] shrink-0">
        {t("chat.notice")}
      </div>

      {/* Messages */}
      <div
        aria-live="polite"
        className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-white"
      >
        <ChatMessageBubble
          message={{ id: "greeting", role: "assistant", content: greetingText }}
        />

        {messages.length === 0 && (
          <ChatQuickReplies onSelect={(q) => sendMessage(q)} />
        )}

        {messages.map((msg) => (
          <ChatMessageBubble
            key={msg.id}
            message={msg}
            onRetry={(text) => sendMessage(text)}
          />
        ))}

        {isSending && (
          <div className="flex items-start">
            <div className="rounded-[12px] bg-[#E6F4EE] px-4 py-3 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#12805C] animate-bounce [animation-delay:0ms]" />
              <span className="h-2 w-2 rounded-full bg-[#12805C] animate-bounce [animation-delay:150ms]" />
              <span className="h-2 w-2 rounded-full bg-[#12805C] animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      <div id="zms-turnstile-box" className="hidden" />

      <ChatInput disabled={isSending} onSend={(txt) => sendMessage(txt)} />
    </div>
  );
}
