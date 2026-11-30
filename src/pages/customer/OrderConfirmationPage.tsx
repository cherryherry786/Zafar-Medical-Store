import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../contexts/AuthContext";
import { useSettings } from "../../contexts/SettingsContext";
import { formatDateTimePK, formatRs } from "../../lib/format";
import { buildWhatsappGreetingUrl } from "../../lib/whatsapp";
import { ordersService, type OrderDetailBundle } from "../../services/ordersService";

const PAYMENT_LABELS: Record<string, string> = {
  cod: "Cash on delivery",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  bank_transfer: "Bank transfer",
};

export default function OrderConfirmationPage() {
  const { t } = useTranslation();
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { user } = useAuth();
  const { settings } = useSettings();

  const [bundle, setBundle] = useState<OrderDetailBundle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderNumber || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    ordersService
      .getMyOrder(orderNumber, user.id)
      .then(setBundle)
      .catch(() => setBundle(null))
      .finally(() => setLoading(false));
  }, [orderNumber, user]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 flex flex-col gap-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <EmptyState
          icon="receipt_long"
          title="Order not found"
          description="We could not find this order in your account."
          action={
            <Link to="/account/orders">
              <Button variant="primary">View my orders</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { order, items } = bundle;
  const shareUrl = buildWhatsappGreetingUrl(
    settings.whatsapp_number,
    `Assalam-o-Alaikum Zafar Medical Store, I placed order ${order.order_number} (Total: ${formatRs(
      order.total
    )}). Please confirm delivery.`
  );

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-6">
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-6 md:p-8 text-center shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
        <div className="h-14 w-14 rounded-full bg-[#E6F4EE] text-[#12805C] flex items-center justify-center mx-auto mb-4">
          <span className="material-symbols-outlined text-[32px]">
            check_circle
          </span>
        </div>
        <h1 className="text-2xl font-bold text-[#14261F]">
          {t("orders.confirmedTitle")}
        </h1>
        <p className="text-sm text-[#5E7068] mt-1">
          {t("orders.orderNumber")}:{" "}
          <span className="font-bold text-[#14261F] tabular-nums">
            {order.order_number}
          </span>
        </p>
        <p className="text-xs text-[#5E7068] mt-1">
          Placed on {formatDateTimePK(order.created_at)}
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-[10px] bg-[#E6F4EE] px-4 py-2 text-sm font-medium text-[#0B5D43]">
          <span className="material-symbols-outlined text-[18px]">schedule</span>
          <span>
            {t("orders.estimatedDelivery")}: {settings.delivery_estimate}
          </span>
        </div>

        {order.requires_prescription && (
          <p className="mt-4 text-sm text-[#946800] bg-[#FFF6DB] border border-[#F3DC8D] rounded-[10px] px-4 py-2.5">
            {t("orders.rxConfirmNote")}
          </p>
        )}
      </div>

      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-[#14261F]">Order summary</h2>
        <ul className="divide-y divide-[#D8E5DE]">
          {items.map((item) => (
            <li
              key={item.id}
              className="py-2.5 flex items-center justify-between text-sm"
            >
              <div>
                <p className="font-medium text-[#14261F]">{item.product_name}</p>
                <p className="text-xs text-[#5E7068] tabular-nums">
                  {formatRs(item.unit_price)} × {item.quantity}
                </p>
              </div>
              <span className="font-semibold text-[#14261F] tabular-nums">
                {formatRs(item.line_total)}
              </span>
            </li>
          ))}
        </ul>

        <div className="border-t border-[#D8E5DE] pt-3 flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[#5E7068]">{t("cart.subtotal")}</span>
            <span className="font-semibold tabular-nums">
              {formatRs(order.subtotal)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5E7068]">{t("cart.delivery")}</span>
            <span className="font-semibold tabular-nums">
              {order.delivery_fee === 0
                ? t("cart.free")
                : formatRs(order.delivery_fee)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold text-[#14261F] pt-1 border-t border-[#D8E5DE]">
            <span>{t("cart.total")}</span>
            <span className="tabular-nums">{formatRs(order.total)}</span>
          </div>
        </div>

        <div className="border-t border-[#D8E5DE] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs font-semibold text-[#5E7068] uppercase">
              Delivery address
            </p>
            <p className="font-medium text-[#14261F] mt-1">
              {order.customer_name}
            </p>
            <p className="text-[#5E7068]">{order.phone}</p>
            <p className="text-[#5E7068]">
              {order.address_line}
              {order.area ? `, ${order.area}` : ""}
              {order.city ? `, ${order.city}` : ""}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#5E7068] uppercase">
              Payment method
            </p>
            <p className="font-medium text-[#14261F] mt-1">
              {PAYMENT_LABELS[order.payment_method] || order.payment_method}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to={`/account/orders/${order.order_number}`}>
          <Button variant="primary" size="lg">
            {t("orders.trackOrder")}
          </Button>
        </Link>
        <Link to="/shop">
          <Button variant="outline" size="lg">
            {t("orders.continueShopping")}
          </Button>
        </Link>
        <a href={shareUrl} target="_blank" rel="noopener noreferrer">
          <Button variant="whatsapp" size="lg">
            <span className="material-symbols-outlined text-[20px]">chat</span>
            {t("orders.shareWhatsapp")}
          </Button>
        </a>
      </div>
    </div>
  );
}
