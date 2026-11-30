import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { QuantityStepper } from "../../components/product/QuantityStepper";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { useCart } from "../../contexts/CartContext";
import { useSettings } from "../../contexts/SettingsContext";
import { formatRs } from "../../lib/format";
import { buildWhatsappCartUrl } from "../../lib/whatsapp";

export default function CartPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { items, totals, loading, updateQuantity, removeItem } = useCart();
  const { settings } = useSettings();

  if (loading && items.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
        <div className="h-48 rounded-[12px] bg-[#E6F4EE] animate-pulse" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <EmptyState
          icon="shopping_cart"
          title={t("cart.emptyTitle")}
          description={t("cart.emptyDesc")}
          action={
            <Link to="/shop">
              <Button variant="primary" size="lg">
                {t("cart.startShopping")}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const whatsappUrl = buildWhatsappCartUrl(
    settings.whatsapp_number,
    items.map((i) => ({
      name: i.product.name,
      quantity: i.quantity,
      unitPrice: i.product.effective_price,
    })),
    totals.subtotal,
    totals.deliveryFee,
    totals.total
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8 pb-28 md:pb-10">
      <h1 className="text-2xl md:text-3xl font-bold text-[#14261F] mb-5">
        {t("cart.title")}
      </h1>

      {totals.hasPrescriptionItem && (
        <div className="mb-5 rounded-[12px] bg-[#E6F4EE] border border-[#BCE2D2] px-4 py-3 flex items-center gap-3 text-sm text-[#0B5D43]">
          <span className="material-symbols-outlined text-[20px] shrink-0">
            clinical_notes
          </span>
          <span>{t("cart.rxBanner")}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Line Items */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          {items.map(({ product, quantity, lineTotal }) => {
            const maxQty = Math.min(product.stock_qty, product.max_qty_per_order);
            return (
              <div
                key={product.id}
                className="bg-white border border-[#D8E5DE] rounded-[12px] p-4 flex items-center gap-4 shadow-[0_2px_8px_rgba(20,38,31,0.06)]"
              >
                <Link
                  to={`/product/${product.slug}`}
                  className="h-20 w-20 rounded-[10px] bg-[#E6F4EE] overflow-hidden flex items-center justify-center shrink-0"
                >
                  {product.primary_image_url ? (
                    <img
                      src={product.primary_image_url}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-[28px] text-[#12805C]">
                      medication
                    </span>
                  )}
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${product.slug}`}
                      className="text-sm sm:text-base font-semibold text-[#14261F] hover:text-[#12805C]"
                    >
                      {product.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="text-xs font-medium text-[#D64545] hover:underline shrink-0"
                    >
                      {t("cart.remove")}
                    </button>
                  </div>

                  {product.requires_prescription && (
                    <span className="inline-block mt-1 text-[11px] font-semibold text-[#D64545] bg-[#FDECEC] px-2 py-0.5 rounded-full">
                      {t("product.rxNeeded")}
                    </span>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-[#5E7068] tabular-nums">
                      {formatRs(product.effective_price)} each
                    </span>
                    <div className="flex items-center gap-4">
                      <QuantityStepper
                        value={quantity}
                        max={maxQty}
                        onChange={(next) => updateQuantity(product.id, next)}
                        label={product.name}
                      />
                      <span className="text-base font-bold text-[#14261F] tabular-nums min-w-[72px] text-end">
                        {formatRs(lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <aside className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-[#14261F]">
            Order summary
          </h2>

          <div className="text-xs rounded-[10px] bg-[#F6F9F7] border border-[#D8E5DE] p-3 text-[#0B5D43]">
            {totals.amountToFreeDelivery > 0
              ? t("cart.freeDeliveryHint", {
                  amount: formatRs(totals.amountToFreeDelivery),
                })
              : t("cart.freeDeliveryUnlocked")}
          </div>

          <div className="flex flex-col gap-2.5 text-sm border-b border-[#D8E5DE] pb-4">
            <div className="flex justify-between">
              <span className="text-[#5E7068]">{t("cart.subtotal")}</span>
              <span className="font-semibold text-[#14261F] tabular-nums">
                {formatRs(totals.subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5E7068]">{t("cart.delivery")}</span>
              <span className="font-semibold text-[#14261F] tabular-nums">
                {totals.deliveryFee === 0
                  ? t("cart.free")
                  : formatRs(totals.deliveryFee)}
              </span>
            </div>
          </div>

          <div className="flex justify-between text-base font-bold text-[#14261F]">
            <span>{t("cart.total")}</span>
            <span className="tabular-nums">{formatRs(totals.total)}</span>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate("/checkout")}
              className="w-full"
            >
              {t("cart.proceedCheckout")}
            </Button>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="whatsapp" size="lg" className="w-full">
                <span className="material-symbols-outlined text-[20px]">chat</span>
                {t("cart.sendWhatsapp")}
              </Button>
            </a>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Total Bar */}
      <div className="md:hidden fixed bottom-16 inset-x-0 z-20 bg-white border-t border-[#D8E5DE] px-4 py-2.5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#5E7068]">{t("cart.total")}</p>
          <p className="text-base font-bold text-[#14261F] tabular-nums">
            {formatRs(totals.total)}
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => navigate("/checkout")}
          className="flex-1 max-w-[200px]"
        >
          {t("cart.proceedCheckout")}
        </Button>
      </div>
    </div>
  );
}
