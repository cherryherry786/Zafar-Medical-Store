import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router-dom";
import { applyDocumentLanguage } from "../../i18n";
import { ChatLauncher } from "../chat/ChatLauncher";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { MobileTabBar } from "./MobileTabBar";
import { WhatsAppButton } from "./WhatsAppButton";

const ChatPanel = lazy(() => import("../chat/ChatPanel"));

export function CustomerLayout() {
  const { i18n } = useTranslation();
  const [chatOpen, setChatOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const lang = i18n.language === "ur" ? "ur" : "en";
    applyDocumentLanguage(lang, false);
  }, [i18n.language]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F9F7]">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileTabBar />
      <WhatsAppButton />
      <ChatLauncher
        ref={launcherRef}
        open={chatOpen}
        onClick={() => setChatOpen(true)}
      />
      <Suspense fallback={null}>
        {chatOpen && (
          <ChatPanel
            open={chatOpen}
            onClose={() => setChatOpen(false)}
            launcherRef={launcherRef}
          />
        )}
      </Suspense>
    </div>
  );
}
