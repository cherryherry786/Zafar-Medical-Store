import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ProductCard } from "../../components/product/ProductCard";
import { QuantityStepper } from "../../components/product/QuantityStepper";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { useCart } from "../../contexts/CartContext";
import { useSettings } from "../../contexts/SettingsContext";
import { formatRs } from "../../lib/format";
import { buildWhatsappProductUrl } from "../../lib/whatsapp";
import { productsService } from "../../services/productsService";
import type { ProductImage, ShopProduct } from "../../types/database";

type DetailTab = "description" | "usage" | "warnings" | "ingredients";

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t } = useTranslation();
  const { addItem } = useCart();
  const { settings } = useSettings();

  const [product, setProduct] = useState<ShopProduct | null>(null);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [related, setRelated] = useState<ShopProduct[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>("description");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    setQuantity(1);
    productsService
      .getProductBySlug(slug)
      .then(async (res) => {
        if (!res) {
          setNotFound(true);
          return;
        }
        setProduct(res.product);
        setImages(res.images);
        setSelectedImage(
          res.images[0]?.image_url || res.product.primary_image_url || null
        );
        const rel = await productsService.getRelatedProducts(
          res.product.category_id,
          res.product.id,
          4
        );
        setRelated(rel);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-pulse">
          <div className="aspect-[4/3] rounded-[12px] bg-[#E6F4EE]" />
          <div className="flex flex-col gap-4">
            <div className="h-8 w-2/3 rounded bg-[#E6F4EE]" />
            <div className="h-6 w-1/3 rounded bg-[#E6F4EE]" />
            <div className="h-12 w-full rounded-[10px] bg-[#E6F4EE]" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <EmptyState
          icon="medication"
          title="Medicine not found"
          description="This item may have been moved or is no longer available."
          action={
            <Link to="/shop">
              <Button variant="primary">Browse all medicines</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const isOutOfStock = product.stock_qty <= 0;
  const maxQty = Math.max(1, Math.min(product.stock_qty, product.max_qty_per_order));
  const whatsappUrl = buildWhatsappProductUrl(
    settings.whatsapp_number,
    product.name,
    quantity,
    product.effective_price
  );

  const tabText: Record<DetailTab, string> = {
    description: product.description || "Standard pharmacy item.",
    usage:
      product.usage_dosage ||
      "Read the package leaflet carefully and ask our pharmacist if unsure.",
    warnings:
      product.warnings ||
      "Keep out of reach of children. Store in a cool, dry place.",
    ingredients: product.ingredients || product.generic_name || "Refer to pack label.",
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8 pb-24 md:pb-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#5E7068] mb-5 flex items-center gap-1.5">
        <Link to="/" className="hover:text-[#12805C]">
          {t("shop.breadcrumbHome")}
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#12805C]">
          {t("shop.breadcrumbShop")}
        </Link>
        <span>/</span>
        <span className="text-[#14261F] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Detail Card */}
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 md:p-8 shadow-[0_2px_8px_rgba(20,38,31,0.06)] grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Image Gallery */}
        <div className="flex flex-col gap-3">
          <div className="aspect-[4/3] w-full rounded-[12px] bg-[#E6F4EE] overflow-hidden flex items-center justify-center">
            {selectedImage ? (
              <img
                src={selectedImage}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="material-symbols-outlined text-[64px] text-[#12805C]">
                medication
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(img.image_url)}
                  className={`h-16 w-20 rounded-[8px] border overflow-hidden shrink-0 ${
                    selectedImage === img.image_url
                      ? "border-[#12805C] ring-2 ring-[#12805C]/30"
                      : "border-[#D8E5DE]"
                  }`}
                >
                  <img
                    src={img.image_url}
                    alt={img.alt_text || product.name}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/shop?category=${product.category_slug}`}
              className="text-xs font-semibold text-[#12805C] bg-[#E6F4EE] px-2.5 py-1 rounded-full"
            >
              {product.category_name_en}
            </Link>
            {product.requires_prescription && (
              <span className="text-xs font-semibold bg-[#FDECEC] text-[#D64545] border border-[#F5BDBD] px-2.5 py-1 rounded-full">
                {t("product.rxNeeded")}
              </span>
            )}
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-[#14261F]">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#5E7068]">
            {product.brand && <span>Brand: {product.brand}</span>}
            {product.pack_size && <span>Pack: {product.pack_size}</span>}
          </div>

          <div className="flex items-baseline gap-3 pt-1">
            <span className="text-2xl font-bold text-[#14261F] tabular-nums">
              {formatRs(product.effective_price)}
            </span>
            {product.discount_price !== null && (
              <span className="text-base text-[#5E7068] line-through tabular-nums">
                {formatRs(product.price)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-sm font-semibold">
            {isOutOfStock ? (
              <span className="text-[#D64545]">{t("product.outOfStock")}</span>
            ) : (
              <span className="text-[#12805C]">
                {t("product.inStock")}
                {product.stock_qty <= product.low_stock_threshold &&
                  ` · ${t("product.onlyLeft", { count: product.stock_qty })}`}
              </span>
            )}
          </div>

          {!isOutOfStock && (
            <div className="flex items-center gap-4 pt-2">
              <span className="text-sm font-medium text-[#14261F]">
                {t("product.quantity")}
              </span>
              <QuantityStepper
                value={quantity}
                max={maxQty}
                onChange={setQuantity}
                label={product.name}
              />
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              variant="primary"
              size="lg"
              disabled={isOutOfStock}
              onClick={() => addItem(product, quantity)}
              className="flex-1"
            >
              {isOutOfStock ? t("product.outOfStock") : t("product.addToCart")}
            </Button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1"
            >
              <Button variant="whatsapp" size="lg" className="w-full">
                <span className="material-symbols-outlined text-[20px]">chat</span>
                {t("product.orderWhatsapp")}
              </Button>
            </a>
          </div>

          <p className="text-xs text-[#5E7068] bg-[#F6F9F7] border border-[#D8E5DE] rounded-[10px] p-3 mt-1">
            {t("product.calmNote")}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <section className="mt-8 bg-white border border-[#D8E5DE] rounded-[12px] p-5 md:p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
        <div className="flex flex-wrap gap-2 border-b border-[#D8E5DE] pb-3 mb-4">
          {(
            [
              ["description", t("product.description")],
              ["usage", t("product.usage")],
              ["warnings", t("product.warnings")],
              ["ingredients", t("product.ingredients")],
            ] as [DetailTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`px-4 py-2 rounded-[10px] text-sm font-semibold transition-colors ${
                activeTab === key
                  ? "bg-[#12805C] text-white"
                  : "text-[#5E7068] hover:bg-[#E6F4EE] hover:text-[#14261F]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-sm text-[#14261F] leading-relaxed whitespace-pre-line">
          {tabText[activeTab]}
        </p>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-[#14261F] mb-4">
            {t("product.relatedTitle")}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bar */}
      <div className="md:hidden fixed bottom-16 inset-x-0 z-20 bg-white border-t border-[#D8E5DE] px-4 py-2.5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#5E7068]">Price</p>
          <p className="text-base font-bold text-[#14261F] tabular-nums">
            {formatRs(product.effective_price)}
          </p>
        </div>
        <Button
          variant="primary"
          disabled={isOutOfStock}
          onClick={() => addItem(product, quantity)}
          className="flex-1 max-w-[200px]"
        >
          {isOutOfStock ? t("product.outOfStock") : t("product.addToCart")}
        </Button>
      </div>
    </div>
  );
}
