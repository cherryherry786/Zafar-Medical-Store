import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";

export function MobileTabBar() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { totals } = useCart();

  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[10px] xs:text-[11px] font-medium transition-colors active:scale-95 ${
      isActive ? "text-[#12805C] font-semibold" : "text-[#5E7068]"
    }`;

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 min-h-16 bg-white/95 backdrop-blur-md border-t border-[#D8E5DE] flex items-center justify-around px-1 pb-[env(safe-area-inset-bottom)]"
    >
      <NavLink to="/" end className={itemClass}>
        <span className="material-symbols-outlined text-[22px]">home</span>
        <span className="max-w-full truncate">{t("nav.home")}</span>
      </NavLink>
      <NavLink to="/shop" className={itemClass}>
        <span className="material-symbols-outlined text-[22px]">storefront</span>
        <span className="max-w-full truncate">{t("nav.shop")}</span>
      </NavLink>
      <NavLink to="/cart" className={itemClass}>
        <span className="relative">
          <span className="material-symbols-outlined text-[22px]">shopping_cart</span>
          {totals.itemsCount > 0 && (
            <span className="absolute -top-1 -end-2 h-4 min-w-4 px-1 rounded-full bg-[#12805C] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {totals.itemsCount}
            </span>
          )}
        </span>
        <span className="max-w-full truncate">{t("nav.cart")}</span>
      </NavLink>
      <NavLink to="/account/orders" className={itemClass}>
        <span className="material-symbols-outlined text-[22px]">receipt_long</span>
        <span className="max-w-full truncate">{t("nav.orders")}</span>
      </NavLink>
      <NavLink to={user ? "/account/profile" : "/login"} className={itemClass}>
        <span className="material-symbols-outlined text-[22px]">person</span>
        <span className="max-w-full truncate">{t("nav.account")}</span>
      </NavLink>
    </nav>
  );
}
