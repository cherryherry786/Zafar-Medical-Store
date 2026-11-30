import { useTranslation } from "react-i18next";

interface HandoffButtonProps {
  url: string;
}

export function HandoffButton({ url }: HandoffButtonProps) {
  const { t } = useTranslation();
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#25D366] hover:bg-[#1fb857] text-white text-xs font-semibold px-3.5 py-2.5 transition-colors"
    >
      <span className="material-symbols-outlined text-[18px]">chat</span>
      <span>{t("chat.handoff")}</span>
    </a>
  );
}
