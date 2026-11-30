import { useTranslation } from "react-i18next";
import { HandoffButton } from "./HandoffButton";
import type { UiChatMessage } from "../../hooks/useChat";

function hasArabicScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

interface ChatMessageBubbleProps {
  message: UiChatMessage;
  onRetry?: (text: string) => void;
}

export function ChatMessageBubble({
  message,
  onRetry,
}: ChatMessageBubbleProps) {
  const { t } = useTranslation();
  const isUser = message.role === "user";
  const isUrdu = hasArabicScript(message.content);

  return (
    <div className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
      <div
        dir={isUrdu ? "rtl" : "ltr"}
        className={`max-w-[85%] rounded-[12px] px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words ${
          isUrdu ? "font-urdu text-right" : "leading-relaxed"
        } ${
          isUser
            ? "bg-[#12805C] text-white"
            : message.isError
              ? "bg-[#FDECEC] text-[#D64545] border border-[#F5BDBD]"
              : "bg-[#E6F4EE] text-[#14261F]"
        }`}
      >
        {message.content}
      </div>

      {message.isError && message.retryText && onRetry && (
        <button
          type="button"
          onClick={() => onRetry(message.retryText!)}
          className="mt-1.5 text-xs font-semibold text-[#12805C] hover:underline"
        >
          {t("chat.retry")}
        </button>
      )}

      {message.handoffWhatsappUrl && (
        <div className="w-full max-w-[85%]">
          <HandoffButton url={message.handoffWhatsappUrl} />
        </div>
      )}
    </div>
  );
}
