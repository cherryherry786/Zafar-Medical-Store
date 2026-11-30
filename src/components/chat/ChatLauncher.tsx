import { forwardRef } from "react";
import { useTranslation } from "react-i18next";

interface ChatLauncherProps {
  onClick: () => void;
  open: boolean;
}

export const ChatLauncher = forwardRef<HTMLButtonElement, ChatLauncherProps>(
  ({ onClick, open }, ref) => {
    const { t } = useTranslation();
    if (open) return null;

    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        aria-label={t("chat.launcherLabel")}
        className="no-print fixed bottom-36 md:bottom-22 end-4 md:end-6 z-40 h-14 px-4 rounded-full bg-[#12805C] hover:bg-[#0B5D43] text-white shadow-[0_4px_14px_rgba(18,128,92,0.35)] flex items-center gap-2 transition-colors"
      >
        <span className="material-symbols-outlined text-[24px]">
          smart_toy
        </span>
        <span className="hidden md:inline text-sm font-semibold whitespace-nowrap">
          {t("chat.launcherLabel")}
        </span>
      </button>
    );
  }
);
ChatLauncher.displayName = "ChatLauncher";
