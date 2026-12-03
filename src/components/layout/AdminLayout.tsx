import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useSettings } from "../../contexts/SettingsContext";
import { applyDocumentLanguage } from "../../i18n";
import { adminService } from "../../services/adminService";
import { BackButton } from "../ui/BackButton";
import { Logo } from "../ui/Logo";

const MENU_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/admin/products", label: "Products", icon: "medication" },
  { to: "/admin/categories", label: "Categories", icon: "category" },
  { to: "/admin/orders", label: "Orders", icon: "receipt_long" },
  { to: "/admin/prescriptions", label: "Prescriptions", icon: "clinical_notes" },
  { to: "/admin/customers", label: "Customers", icon: "group" },
  { to: "/admin/settings", label: "Settings", icon: "settings" },
];

export function AdminLayout({ title = "Admin Panel" }: { title?: string }) {
  const { signOut } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingOrders, setPendingOrders] = useState(0);

  useEffect(() => {
    applyDocumentLanguage("en", true);
    adminService
      .getDashboardStats()
      .then((res) => setPendingOrders(res.stats.pending_orders))
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await signOut();
    navigate("/admin/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors active:scale-[0.99] ${
      isActive
        ? "bg-[#12805C] text-white"
        : "text-white/85 hover:bg-white/10 hover:text-white"
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full min-h-0 bg-[#0B5D43] text-white p-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="pb-5 mb-4 border-b border-white/15">
        <Logo to="/admin" lightText subtitle="Admin" />
      </div>

      <nav aria-label="Admin navigation" className="flex-1 min-h-0 flex flex-col gap-1 overflow-y-auto overscroll-contain">
        {MENU_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setDrawerOpen(false)}
            className={navLinkClass}
          >
            <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="pt-4 border-t border-white/15 flex flex-col gap-2 shrink-0 pb-[env(safe-area-inset-bottom)]">
        <Link to="/" className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs text-white/80 hover:bg-white/10">
          <span className="material-symbols-outlined text-[18px]">open_in_new</span>
          <span>View storefront</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-white/90 hover:bg-white/10 w-full text-start"
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen min-h-[100dvh] flex bg-[#F6F9F7]">
      <aside className="no-print hidden lg:block w-64 shrink-0">
        <div className="fixed inset-y-0 start-0 w-64">{sidebarContent}</div>
      </aside>

      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/50"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            className="w-[min(84vw,18rem)] h-full shadow-2xl animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
          <button
            type="button"
            aria-label="Close admin menu"
            className="flex-1"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print min-h-16 bg-white border-b border-[#D8E5DE] px-3 sm:px-4 md:px-6 py-2 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-20 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <BackButton fallbackPath="/admin" />
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              aria-expanded={drawerOpen}
              className="lg:hidden h-10 w-10 shrink-0 rounded-xl border border-[#D8E5DE] flex items-center justify-center text-[#14261F] active:bg-[#E6F4EE]"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#14261F] truncate">{settings.store_name}</p>
              <p className="hidden sm:block text-xs text-[#5E7068] truncate">{settings.address}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {pendingOrders > 0 && (
              <Link
                to="/admin/orders?status=pending"
                aria-label={`${pendingOrders} pending orders`}
                className="relative h-10 px-2.5 sm:px-3 rounded-xl border border-[#D8E5DE] flex items-center gap-1.5 text-sm font-medium text-[#14261F] hover:bg-[#E6F4EE]"
              >
                <span className="material-symbols-outlined text-[20px] text-[#E0A100]">notifications</span>
                <span className="tabular-nums text-xs font-bold">{pendingOrders}</span>
              </Link>
            )}
            <div className="flex items-center gap-1.5 sm:gap-2 ps-1 sm:ps-2">
              <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#12805C] text-white text-xs font-bold flex items-center justify-center">A</div>
              <span className="hidden sm:inline text-sm font-semibold text-[#14261F]">Admin</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 md:p-6 max-w-[1280px] w-full mx-auto min-w-0 overflow-x-hidden">
          <h1 className="sr-only">{title}</h1>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
