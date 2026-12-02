import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { STORAGE_KEYS } from "../../config/constants";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";
import { useSettings } from "../../contexts/SettingsContext";
import { applyDocumentLanguage } from "../../i18n";
import { formatRs } from "../../lib/format";
import { profilesService } from "../../services/profilesService";
import { Logo } from "../ui/Logo";

export function Header() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { totals } = useCart();
  const { settings } = useSettings();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const currentLang = i18n.language === "ur" ? "ur" : "en";

  const switchLanguage = async (lang: "en" | "ur") => {
    await i18n.changeLanguage(lang);
    applyDocumentLanguage(lang, false);
    window.localStorage.setItem(STORAGE_KEYS.LANG, lang);
    if (user) {
      profilesService.setPreferredLanguage(user.id, lang).catch(() => {});
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
    setMobileSearchOpen(false);
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive ? "text-[#12805C] font-semibold" : "text-[#14261F] hover:text-[#12805C]"
    }`;

  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-[#D8E5DE]">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-4 md:px-6">
        <div className="h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Logo />

          {/* Desktop Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden lg:flex items-center flex-1 max-w-md relative"
          >
            <label htmlFor="header-search" className="sr-only">
              {t("header.searchLabel")}
            </label>
            <input
              id="header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("header.searchPlaceholder")}
              className="h-10 w-full rounded-[10px] border border-[#D8E5DE] bg-[#F6F9F7] ps-3.5 pe-10 text-sm text-[#14261F] placeholder:text-[#5E7068] focus:border-[#12805C] focus:bg-white"
            />
            <button
              type="submit"
              aria-label={t("header.searchLabel")}
              className="absolute end-1.5 h-8 w-8 rounded-[8px] flex items-center justify-center text-[#5E7068] hover:text-[#12805C]"
            >
              <span className="material-symbols-outlined text-[20px]">search</span>
            </button>
          </form>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-5">
            <NavLink to="/" end className={navClass}>
              {t("nav.home")}
            </NavLink>
            <NavLink to="/shop" className={navClass}>
              {t("nav.shop")}
            </NavLink>
            <NavLink to="/upload-prescription" className={navClass}>
              {t("nav.uploadRx")}
            </NavLink>
            <NavLink to="/contact" className={navClass}>
              {t("nav.contact")}
            </NavLink>
            <NavLink to="/about" className={navClass}>
              {t("nav.about")}
            </NavLink>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label={t("header.searchLabel")}
              className="lg:hidden h-9 w-9 sm:h-10 sm:w-10 rounded-[10px] border border-[#D8E5DE] flex items-center justify-center text-[#14261F] hover:bg-[#E6F4EE]"
            >
              <span className="material-symbols-outlined text-[19px]">search</span>
            </button>

            {/* EN | اردو Switch */}
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center rounded-[10px] border border-[#D8E5DE] bg-[#F6F9F7] p-0.5 text-[11px] sm:text-xs font-semibold shrink-0"
            >
              <button
                type="button"
                onClick={() => switchLanguage("en")}
                className={`px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-[8px] transition-colors ${
                  currentLang === "en"
                    ? "bg-[#12805C] text-white"
                    : "text-[#5E7068] hover:text-[#14261F]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => switchLanguage("ur")}
                className={`px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-[8px] transition-colors ${
                  currentLang === "ur"
                    ? "bg-[#12805C] text-white"
                    : "text-[#5E7068] hover:text-[#14261F]"
                }`}
              >
                اردو
              </button>
            </div>

            {/* Cart Icon with Live Count & Subtotal */}
            <Link
              to="/cart"
              aria-label={`Cart (${totals.itemsCount} items, ${formatRs(totals.subtotal)})`}
              className="inline-flex items-center gap-1.5 sm:gap-2 h-9 px-2 sm:h-10 sm:px-3 rounded-[10px] border border-[#D8E5DE] bg-white hover:bg-[#E6F4EE] transition-colors shrink-0"
            >
              <span className="relative flex items-center text-[#12805C]">
                <span className="material-symbols-outlined text-[20px]">
                  shopping_cart
                </span>
                <span
                  data-testid="header-cart-count"
                  className="ms-1 text-xs font-bold text-[#14261F] tabular-nums"
                >
                  {totals.itemsCount}
                </span>
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-[#14261F] tabular-nums">
                {formatRs(totals.subtotal)}
              </span>
            </Link>

            {/* Account */}
            <Link
              to={
                user
                  ? profile?.role === "admin"
                    ? "/admin"
                    : "/account/profile"
                  : "/signup"
              }
              aria-label={user ? t("nav.account") : "Create customer account"}
              className="hidden md:inline-flex items-center justify-center h-10 px-3 rounded-[10px] border border-[#D8E5DE] bg-white hover:bg-[#E6F4EE] text-sm font-medium text-[#14261F] gap-1.5 shrink-0"
            >
              <span className="material-symbols-outlined text-[20px] text-[#12805C]">
                person
              </span>
              <span className="hidden xl:inline max-w-[100px] truncate">
                {user ? profile?.full_name || t("nav.account") : "Sign up"}
              </span>
            </Link>
          </div>
        </div>

        {/* Expandable Mobile Search */}
        {mobileSearchOpen && (
          <form onSubmit={handleSearchSubmit} className="lg:hidden pb-3">
            <div className="relative flex items-center">
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("header.searchPlaceholder")}
                className="h-11 w-full rounded-[10px] border border-[#D8E5DE] bg-[#F6F9F7] ps-3.5 pe-11 text-sm text-[#14261F]"
              />
              <button
                type="submit"
                aria-label={t("header.searchLabel")}
                className="absolute end-1.5 h-8 w-8 flex items-center justify-center text-[#12805C]"
              >
                <span className="material-symbols-outlined text-[20px]">search</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Subtle Delivery Bar on desktop */}
      <div className="hidden md:block bg-[#E6F4EE] border-t border-[#D8E5DE] text-xs text-[#0B5D43]">
        <div className="max-w-[1280px] mx-auto px-6 py-1.5 flex items-center justify-between">
          <span>
            {t("header.deliveryPrefix")} {settings.delivery_estimate}
          </span>
          <span className="tabular-nums">
            {settings.address} · {settings.phone}
          </span>
        </div>
      </div>
    </header>
  );
}
