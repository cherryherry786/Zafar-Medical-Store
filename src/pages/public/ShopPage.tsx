import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { ProductCard } from "../../components/product/ProductCard";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Modal } from "../../components/ui/Modal";
import { ProductCardSkeleton } from "../../components/ui/Skeleton";
import { SHOP_PAGE_SIZE } from "../../config/constants";
import { useSettings } from "../../contexts/SettingsContext";
import { useDebounce } from "../../hooks/useDebounce";
import { buildWhatsappGreetingUrl } from "../../lib/whatsapp";
import { categoriesService } from "../../services/categoriesService";
import { productsService } from "../../services/productsService";
import type { CategoryCount, ShopProduct } from "../../types/database";

export default function ShopPage() {
  const { t, i18n } = useTranslation();
  const { settings } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const qParam = searchParams.get("q") || "";
  const categoryParam = searchParams.get("category") || "";
  const minParam = searchParams.get("min") || "";
  const maxParam = searchParams.get("max") || "";
  const rxParam = searchParams.get("rx") === "1";
  const inStockParam = searchParams.get("instock") === "1";
  const sortParam = (searchParams.get("sort") || "popular") as
    | "popular"
    | "price_asc"
    | "price_desc";
  const pageParam = Math.max(1, Number(searchParams.get("page") || "1"));

  const [searchInput, setSearchInput] = useState(qParam);
  const debouncedSearch = useDebounce(searchInput, 300);

  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchInput(qParam);
  }, [qParam]);

  useEffect(() => {
    if (debouncedSearch !== qParam) {
      const next = new URLSearchParams(searchParams);
      if (debouncedSearch.trim()) next.set("q", debouncedSearch.trim());
      else next.delete("q");
      next.delete("page");
      setSearchParams(next, { replace: true });
    }
  }, [debouncedSearch]);

  useEffect(() => {
    categoriesService.listCategories().then(setCategories).catch(() => {});
  }, []);

  const fetchProducts = async (pageToLoad: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await productsService.listProducts(
        {
          q: qParam || undefined,
          category: categoryParam || undefined,
          minPrice: minParam ? Number(minParam) : undefined,
          maxPrice: maxParam ? Number(maxParam) : undefined,
          rxOnly: rxParam,
          inStockOnly: inStockParam,
          sort: sortParam,
        },
        pageToLoad,
        SHOP_PAGE_SIZE
      );
      setTotal(res.total);
      setProducts((prev) => (append ? [...prev, ...res.items] : res.items));
    } catch {
      setError("Could not load medicines. Please try again.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchProducts(1, false);
  }, [qParam, categoryParam, minParam, maxParam, rxParam, inStockParam, sortParam]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchInput("");
    setSearchParams(new URLSearchParams());
  };

  const handleLoadMore = () => {
    const nextPage = Math.ceil(products.length / SHOP_PAGE_SIZE) + 1;
    fetchProducts(nextPage, true);
  };

  const isUr = i18n.language === "ur";
  const whatsappAskUrl = buildWhatsappGreetingUrl(
    settings.whatsapp_number,
    `Assalam-o-Alaikum, I am looking for ${qParam || "a medicine"} at Zafar Medical Store.`
  );

  const filterSidebar = (
    <div className="flex flex-col gap-5">
      <div>
        <h3 className="text-sm font-semibold text-[#14261F] mb-2.5">
          {t("shop.categories")}
        </h3>
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2.5 text-sm text-[#14261F] cursor-pointer">
            <input
              type="radio"
              name="category-filter"
              checked={!categoryParam}
              onChange={() => updateParam("category", null)}
              className="accent-[#12805C]"
            />
            <span>All categories</span>
          </label>
          {categories.map((cat) => (
            <label
              key={cat.id}
              className="flex items-center justify-between gap-2 text-sm text-[#14261F] cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <input
                  type="radio"
                  name="category-filter"
                  checked={categoryParam === cat.slug}
                  onChange={() => updateParam("category", cat.slug)}
                  className="accent-[#12805C]"
                />
                <span className={isUr && cat.name_ur ? "font-urdu" : ""}>
                  {isUr && cat.name_ur ? cat.name_ur : cat.name_en}
                </span>
              </span>
              <span className="text-xs text-[#5E7068] tabular-nums">
                {cat.product_count}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-[#D8E5DE] pt-4">
        <h3 className="text-sm font-semibold text-[#14261F] mb-2.5">
          {t("shop.priceRange")}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder={t("shop.minPrice")}
            value={minParam}
            onChange={(e) => updateParam("min", e.target.value || null)}
            className="h-10 rounded-[10px] border border-[#D8E5DE] px-3 text-sm bg-white"
          />
          <input
            type="number"
            min={0}
            placeholder={t("shop.maxPrice")}
            value={maxParam}
            onChange={(e) => updateParam("max", e.target.value || null)}
            className="h-10 rounded-[10px] border border-[#D8E5DE] px-3 text-sm bg-white"
          />
        </div>
      </div>

      <div className="border-t border-[#D8E5DE] pt-4 flex flex-col gap-3">
        <label className="flex items-center justify-between gap-2 text-sm text-[#14261F] cursor-pointer">
          <span>{t("shop.rxRequired")}</span>
          <input
            type="checkbox"
            checked={rxParam}
            onChange={(e) => updateParam("rx", e.target.checked ? "1" : null)}
            className="h-4 w-4 accent-[#12805C]"
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-sm text-[#14261F] cursor-pointer">
          <span>{t("shop.inStockOnly")}</span>
          <input
            type="checkbox"
            checked={inStockParam}
            onChange={(e) =>
              updateParam("instock", e.target.checked ? "1" : null)
            }
            className="h-4 w-4 accent-[#12805C]"
          />
        </label>
      </div>

      <Button variant="outline" size="sm" onClick={clearAllFilters}>
        {t("shop.clearFilters")}
      </Button>
    </div>
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#5E7068] mb-3 flex items-center gap-1.5">
        <Link to="/" className="hover:text-[#12805C]">
          {t("shop.breadcrumbHome")}
        </Link>
        <span>/</span>
        <span className="text-[#14261F] font-medium">{t("shop.breadcrumbShop")}</span>
      </nav>

      {/* Top Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#14261F]">
            {t("shop.title")}
          </h1>
          <p className="text-sm text-[#5E7068] mt-1 tabular-nums">
            {t("shop.resultsCount", { count: total })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t("header.searchPlaceholder")}
            aria-label={t("header.searchLabel")}
            className="h-10 w-full sm:w-56 rounded-[10px] border border-[#D8E5DE] bg-white px-3.5 text-sm text-[#14261F]"
          />

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-10 px-3.5 rounded-[10px] border border-[#D8E5DE] bg-white text-sm font-medium text-[#14261F] inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
            <span>{t("shop.filters")}</span>
          </button>

          <select
            aria-label="Sort products"
            value={sortParam}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="h-10 rounded-[10px] border border-[#D8E5DE] bg-white px-3 text-sm text-[#14261F]"
          >
            <option value="popular">{t("shop.sortPopular")}</option>
            <option value="price_asc">{t("shop.sortPriceAsc")}</option>
            <option value="price_desc">{t("shop.sortPriceDesc")}</option>
          </select>
        </div>
      </div>

      {/* Main Grid */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          {filterSidebar}
        </aside>

        <div className="flex-1 w-full">
          {error ? (
            <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-6 text-center">
              <p className="text-sm text-[#D64545] mb-3">{error}</p>
              <Button variant="outline" onClick={() => fetchProducts(pageParam, false)}>
                Retry
              </Button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon="search_off"
              title={t("shop.emptyTitle")}
              description={t("shop.emptyDesc")}
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button variant="outline" onClick={clearAllFilters}>
                    {t("shop.clearFilters")}
                  </Button>
                  <a href={whatsappAskUrl} target="_blank" rel="noopener noreferrer">
                    <Button variant="whatsapp">{t("shop.askWhatsapp")}</Button>
                  </a>
                </div>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {products.map((prod) => (
                  <ProductCard key={prod.id} product={prod} />
                ))}
              </div>

              {products.length < total && (
                <div className="mt-8 flex justify-center">
                  <Button
                    variant="outline"
                    size="lg"
                    loading={loadingMore}
                    onClick={handleLoadMore}
                  >
                    {t("shop.loadMore")}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Bottom Sheet */}
      <Modal
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title={t("shop.filters")}
      >
        {filterSidebar}
        <div className="mt-5">
          <Button
            variant="primary"
            className="w-full"
            onClick={() => setMobileFiltersOpen(false)}
          >
            {t("shop.applyFilters")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
