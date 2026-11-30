import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { CHAT_MAX_CHARS } from "../../config/constants";

interface ChatInputProps {
  disabled: boolean;
  onSend: (text: string) => void;
}

export function ChatInput({ disabled, onSend }: ChatInputProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState("");

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="border-t border-[#D8E5DE] bg-white p-3">
      <div className="flex items-end gap-2">
        <label htmlFor="zafar-chat-input" className="sr-only">
          {t("chat.placeholder")}
        </label>
        <textarea
          id="zafar-chat-input"
          rows={1}
          maxLength={CHAT_MAX_CHARS}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("chat.placeholder")}
          className="min-h-[48px] max-h-28 flex-1 resize-none rounded-[10px] border border-[#D8E5DE] px-3.5 py-3 text-sm text-[#14261F] placeholder:text-[#5E7068] focus:border-[#12805C]"
        />
        <button
          type="button"
          disabled={disabled || !value.trim()}
          onClick={submit}
          aria-label={t("chat.send")}
          className="h-12 w-12 rounded-[10px] bg-[#12805C] text-white flex items-center justify-center hover:bg-[#0B5D43] disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">send</span>
        </button>
      </div>
    </div>
  );
}
