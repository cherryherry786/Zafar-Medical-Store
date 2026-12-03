import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ProductCard } from "../../components/product/ProductCard";
import { Button } from "../../components/ui/Button";
import { ProductCardSkeleton } from "../../components/ui/Skeleton";
import { HERO_IMAGE_URL } from "../../config/constants";
import { useSettings } from "../../contexts/SettingsContext";
import { formatRs } from "../../lib/format";
import { buildWhatsappGreetingUrl } from "../../lib/whatsapp";
import { bannersService } from "../../services/bannersService";
import { categoriesService } from "../../services/categoriesService";
import { productsService } from "../../services/productsService";
import type { Banner, CategoryCount, ShopProduct } from "../../types/database";

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const { settings } = useSettings();
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, prods, bns] = await Promise.all([
        categoriesService.listCategories(),
        productsService.listProducts({ sort: "popular" }, 1, 8),
        bannersService.listActiveBanners(),
      ]);
      setCategories(cats.slice(0, 8));
      setProducts(prods.items);
      setBanners(bns);
    } catch {
      setError("Could not load storefront products. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const isUr = i18n.language === "ur";
  const activeBanner = banners[0];
  const whatsappUrl = buildWhatsappGreetingUrl(
    settings.whatsapp_number,
    "Assalam-o-Alaikum, I would like to place an order with Zafar Medical Store."
  );

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-10 flex flex-col gap-7 sm:gap-10 mobile-bottom-space">
      {/* Hero */}
      <section className="bg-white border border-[#D8E5DE] rounded-xl sm:rounded-[12px] overflow-hidden shadow-[0_2px_8px_rgba(20,38,31,0.06)] grid grid-cols-1 lg:grid-cols-2 items-stretch">
        <div className="p-4 sm:p-6 md:p-10 flex flex-col justify-center gap-4 sm:gap-5">
          <h1
            className={`text-2xl sm:text-3xl md:text-4xl font-bold text-[#14261F] leading-tight text-balance ${
              isUr ? "font-urdu" : ""
            }`}
          >
            {t("home.heroTitle")}
          </h1>
          <p className="text-sm sm:text-base text-[#5E7068] max-w-xl leading-relaxed">
            {t("home.heroSubtitle")}
          </p>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
            <Link to="/shop" className="w-full sm:w-auto">
              <Button variant="primary" size="lg" className="w-full sm:w-auto">
                {t("home.shopMedicines")}
              </Button>
            </Link>
            <Link to="/upload-prescription" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                {t("home.uploadPrescription")}
              </Button>
            </Link>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
              <Button variant="whatsapp" size="lg" className="w-full sm:w-auto">
                <span className="material-symbols-outlined text-[20px]">chat</span>
                {t("home.orderWhatsapp")}
              </Button>
            </a>
          </div>
        </div>

        <div className="relative min-h-[190px] sm:min-h-[260px] lg:min-h-[380px] bg-[#E6F4EE]">
          <img
            src={HERO_IMAGE_URL}
            alt="Zafar Medical Store pharmacy counter and delivery package"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Trust Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 md:gap-4">
        {[
          { icon: "verified_user", text: t("home.trust.pharmacist") },
          { icon: "medication", text: t("home.trust.genuine") },
          { icon: "local_shipping", text: t("home.trust.delivery") },
          { icon: "payments", text: t("home.trust.cod") },
        ].map((item) => (
          <div
            key={item.text}
            className="min-w-0 bg-white border border-[#D8E5DE] rounded-xl p-2.5 sm:p-4 flex items-center gap-2 sm:gap-3 shadow-[0_2px_8px_rgba(20,38,31,0.06)]"
          >
            <span className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-[#E6F4EE] text-[#12805C] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[19px] sm:text-[22px]">
                {item.icon}
              </span>
            </span>
            <span className="text-[10px] sm:text-sm font-semibold text-[#14261F] leading-snug">
              {item.text}
            </span>
          </div>
        ))}
      </section>

      {/* Categories */}
      <section className="flex flex-col gap-3 sm:gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl md:text-2xl font-semibold text-[#14261F]">
            {t("home.categoriesTitle")}
          </h2>
          <Link to="/shop" className="text-xs sm:text-sm font-semibold text-[#12805C] hover:underline whitespace-nowrap">
            {t("home.viewAll")}
          </Link>
        </div>

        <div className="flex md:grid md:grid-cols-4 gap-2.5 sm:gap-3 overflow-x-auto pb-2 md:pb-0 snap-x snap-mandatory">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="min-w-[155px] sm:min-w-[180px] md:min-w-0 snap-start bg-white border border-[#D8E5DE] rounded-xl p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3 hover:border-[#12805C] transition-colors shadow-[0_2px_8px_rgba(20,38,31,0.06)]"
            >
              <span className="h-9 w-9 sm:h-11 sm:w-11 rounded-lg bg-[#E6F4EE] text-[#12805C] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px] sm:text-[22px]">{cat.icon}</span>
              </span>
              <div className="min-w-0">
                <p className={`text-xs sm:text-sm font-semibold text-[#14261F] truncate ${
                  isUr && cat.name_ur ? "font-urdu" : ""
                }`}>
                  {isUr && cat.name_ur ? cat.name_ur : cat.name_en}
                </p>
                <p className="text-[10px] sm:text-xs text-[#5E7068] tabular-nums">
                  {cat.product_count} {cat.product_count === 1 ? "item" : "items"}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Products */}
      <section className="flex flex-col gap-3 sm:gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl md:text-2xl font-semibold text-[#14261F]">
            {t("home.popularTitle")}
          </h2>
          <Link to="/shop" className="text-xs sm:text-sm font-semibold text-[#12805C] hover:underline whitespace-nowrap">
            {t("home.viewAll")}
          </Link>
        </div>

        {error ? (
          <div className="bg-white border border-[#D8E5DE] rounded-xl p-5 sm:p-6 text-center">
            <p className="text-sm text-[#D64545] mb-3">{error}</p>
            <Button variant="outline" onClick={loadData}>Retry</Button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {products.map((prod) => <ProductCard key={prod.id} product={prod} />)}
          </div>
        ) : (
          <div className="bg-white border border-[#D8E5DE] rounded-xl p-5 sm:p-6 text-center">
            <p className="text-sm text-[#5E7068]">
              Products are being added to our catalogue. Please check back soon.
            </p>
          </div>
        )}
      </section>

      {/* Offer Banner */}
      <section className="bg-[#0B5D43] text-white rounded-xl p-5 sm:p-6 md:p-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold">
            {activeBanner ? activeBanner.title : `Free delivery above ${formatRs(settings.free_delivery_threshold)}`}
          </h2>
          <p className="text-xs sm:text-sm text-white/85 mt-1 leading-relaxed">
            Standard delivery fee {formatRs(settings.delivery_fee)} · Estimated delivery: {settings.delivery_estimate}
          </p>
        </div>
        <Link to={activeBanner?.link_url || "/shop"} className="w-full md:w-auto shrink-0">
          <Button variant="outline" className="w-full md:w-auto border-white text-white bg-transparent hover:bg-white hover:text-[#0B5D43]">
            {t("home.shopMedicines")}
          </Button>
        </Link>
      </section>

      {/* How Ordering Works */}
      <section className="flex flex-col gap-3 sm:gap-4">
        <h2 className="text-lg sm:text-xl md:text-2xl font-semibold text-[#14261F]">
          {t("home.howItWorksTitle")}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {[
            { icon: "shopping_bag", title: t("home.step1Title"), desc: t("home.step1Desc") },
            { icon: "call", title: t("home.step2Title"), desc: t("home.step2Desc") },
            { icon: "home", title: t("home.step3Title"), desc: t("home.step3Desc") },
          ].map((step) => (
            <div key={step.title} className="bg-white border border-[#D8E5DE] rounded-xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
              <span className="h-10 w-10 rounded-lg bg-[#E6F4EE] text-[#12805C] flex items-center justify-center mb-3">
                <span className="material-symbols-outlined text-[22px]">{step.icon}</span>
              </span>
              <h3 className="text-sm sm:text-base font-semibold text-[#14261F]">{step.title}</h3>
              <p className="text-sm text-[#5E7068] mt-1 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Prescription CTA */}
      <section className="bg-[#E6F4EE] border border-[#D8E5DE] rounded-xl p-5 sm:p-6 md:p-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-[#14261F]">{t("home.rxBannerTitle")}</h2>
          <p className="text-sm text-[#5E7068] mt-1 max-w-xl leading-relaxed">{t("home.rxBannerDesc")}</p>
        </div>
        <Link to="/upload-prescription" className="w-full md:w-auto shrink-0">
          <Button variant="primary" size="lg" className="w-full md:w-auto">
            <span className="material-symbols-outlined text-[20px]">upload_file</span>
            {t("home.rxBannerCta")}
          </Button>
        </Link>
      </section>
    </div>
  );
}
