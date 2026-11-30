import { useSettings } from "../../contexts/SettingsContext";
import { buildWhatsappGreetingUrl } from "../../lib/whatsapp";

export function WhatsAppButton() {
  const { settings } = useSettings();
  const url = buildWhatsappGreetingUrl(settings.whatsapp_number);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="no-print fixed bottom-20 md:bottom-5 end-4 md:end-6 z-40 h-13 w-13 md:h-14 md:w-14 rounded-full bg-[#25D366] hover:bg-[#1fb857] text-white shadow-[0_4px_14px_rgba(37,211,102,0.35)] flex items-center justify-center transition-colors"
    >
      <span className="material-symbols-outlined text-[26px]">chat</span>
    </a>
  );
}
