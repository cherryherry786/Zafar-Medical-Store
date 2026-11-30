import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useCart } from "../../contexts/CartContext";
import { formatRs } from "../../lib/format";
import type { ShopProduct } from "../../types/database";

interface ProductCardProps {
  product: ShopProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { t } = useTranslation();
  const { addItem } = useCart();
  const [imgError, setImgError] = useState(false);

  const isOutOfStock = product.stock_qty <= 0;
  const isLowStock =
    product.stock_qty > 0 && product.stock_qty <= product.low_stock_threshold;

  return (
    <article className="bg-white border border-[#D8E5DE] rounded-[12px] p-4 flex flex-col justify-between gap-3 shadow-[0_2px_8px_rgba(20,38,31,0.06)] hover:-translate-y-0.5 transition-transform">
      <div>
        <Link
          to={`/product/${product.slug}`}
          className="block relative aspect-[4/3] w-full rounded-[10px] bg-[#E6F4EE] overflow-hidden mb-3"
        >
          {product.primary_image_url && !imgError ? (
            <img
              src={product.primary_image_url}
              alt={product.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-[#12805C]">
              <span className="material-symbols-outlined text-[40px]">
                medication
              </span>
            </div>
          )}

          {product.requires_prescription && (
            <span className="absolute top-2 start-2 bg-[#D64545] text-white text-[11px] font-semibold px-2 py-0.5 rounded-full">
              {t("product.rxNeeded")}
            </span>
          )}
          {!product.requires_prescription && isLowStock && (
            <span className="absolute top-2 start-2 bg-[#FFF6DB] text-[#946800] border border-[#F3DC8D] text-[11px] font-semibold px-2 py-0.5 rounded-full">
              {t("product.onlyLeft", { count: product.stock_qty })}
            </span>
          )}
        </Link>

        <p className="text-xs text-[#5E7068] truncate">
          {product.category_name_en}
          {product.pack_size ? ` · ${product.pack_size}` : ""}
        </p>

        <Link
          to={`/product/${product.slug}`}
          className="mt-1 block text-sm sm:text-base font-semibold text-[#14261F] hover:text-[#12805C] line-clamp-2 min-h-[2.5rem]"
        >
          {product.name}
        </Link>
      </div>

      <div className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-[#14261F] tabular-nums">
            {formatRs(product.effective_price)}
          </span>
          {product.discount_price !== null && (
            <span className="text-xs text-[#5E7068] line-through tabular-nums">
              {formatRs(product.price)}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={() => addItem(product, 1)}
          className="h-10 w-full rounded-[10px] bg-[#12805C] text-white text-sm font-semibold hover:bg-[#0B5D43] transition-colors disabled:bg-[#EEF2F0] disabled:text-[#5E7068] disabled:cursor-not-allowed"
        >
          {isOutOfStock ? t("product.outOfStock") : t("product.addToCart")}
        </button>
      </div>
    </article>
  );
}
