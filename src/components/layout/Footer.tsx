import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useSettings } from "../../contexts/SettingsContext";
import { Logo } from "../ui/Logo";

export function Footer() {
  const { t } = useTranslation();
  const { settings } = useSettings();

  return (
    <footer className="no-print bg-[#0B5D43] text-white mt-12 pb-20 md:pb-0">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="flex flex-col gap-3">
          <Logo lightText />
          <p className="text-sm text-white/80 leading-relaxed">
            {settings.tagline}
          </p>
          <p className="text-xs text-white/75">{settings.address}</p>
          <p className="text-xs text-white/75 tabular-nums">
            Phone &amp; WhatsApp: {settings.phone}
          </p>
          {settings.license_note && (
            <p className="text-xs text-white/70 pt-1">{settings.license_note}</p>
          )}
        </div>

        <div>
          <h3 className="text-sm font-semibold mb-3">{t("footer.quickLinks")}</h3>
          <ul className="space-y-2 text-sm text-white/80">
            <li>
              <Link to="/" className="hover:text-white">
                {t("nav.home")}
              </Link>
            </li>
            <li>
              <Link to="/shop" className="hover:text-white">
                {t("nav.shop")}
              </Link>
            </li>
            <li>
              <Link to="/upload-prescription" className="hover:text-white">
                {t("nav.uploadRx")}
              </Link>
            </li>
            <li>
              <Link to="/account/orders" className="hover:text-white">
                {t("footer.trackOrder")}
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-white">
                {t("nav.about")}
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white">
                {t("footer.contactUs")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold mb-3">{t("footer.policies")}</h3>
          <ul className="space-y-2 text-sm text-white/80">
            <li>
              <Link to="/terms" className="hover:text-white">
                {t("footer.terms")}
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-white">
                {t("footer.privacy")}
              </Link>
            </li>
            <li>
              <Link to="/delivery-policy" className="hover:text-white">
                {t("footer.deliveryPolicy")}
              </Link>
            </li>
            <li>
              <Link to="/returns" className="hover:text-white">
                {t("footer.returns")}
              </Link>
            </li>
            <li>
              <Link to="/admin/login" className="hover:text-white/90 text-xs">
                Admin panel
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold mb-3">
            {t("footer.openingHours")}
          </h3>
          <p className="text-sm text-white/80 leading-relaxed mb-3">
            {settings.opening_hours}
          </p>
          <p className="text-xs text-white/75">
            Accepted payments: Cash on delivery, JazzCash, Easypaisa, Bank transfer
          </p>
        </div>
      </div>

      <div className="border-t border-white/15 py-4 px-4 text-center text-xs text-white/75">
        {t("footer.copyright")}
      </div>
    </footer>
  );
}
