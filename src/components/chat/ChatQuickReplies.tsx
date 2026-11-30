import { useTranslation } from "react-i18next";

interface ChatQuickRepliesProps {
  onSelect: (text: string) => void;
}

export function ChatQuickReplies({ onSelect }: ChatQuickRepliesProps) {
  const { t } = useTranslation();

  const chips = [
    t("chat.quickReplies.hours"),
    t("chat.quickReplies.delivery"),
    t("chat.quickReplies.order"),
    t("chat.quickReplies.rx"),
    t("chat.quickReplies.price"),
  ];

  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {chips.map((label) => (
        <button
          key={label}
          type="button"
          onClick={() => onSelect(label)}
          className="rounded-full border border-[#12805C]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#12805C] hover:bg-[#E6F4EE] transition-colors"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
