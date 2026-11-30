import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatusPill } from "../../components/ui/StatusPill";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";
import { useSettings } from "../../contexts/SettingsContext";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { formatDateTimePK, formatRs } from "../../lib/format";
import { buildWhatsappGreetingUrl } from "../../lib/whatsapp";
import { ordersService, type OrderDetailBundle } from "../../services/ordersService";
import type { OrderStatus } from "../../types/database";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "Pending" },
  { status: "confirmed", label: "Confirmed" },
  { status: "out_for_delivery", label: "Out for delivery" },
  { status: "delivered", label: "Delivered" },
];

export default function OrderDetailsPage() {
  const { t } = useTranslation();
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { reorderItems } = useCart();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [bundle, setBundle] = useState<OrderDetailBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = async () => {
    if (!orderNumber || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await ordersService.getMyOrder(orderNumber, user.id);
      setBundle(data);
    } catch {
      setBundle(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [orderNumber, user]);

  const handleReorder = async () => {
    if (!bundle) return;
    await reorderItems(
      bundle.items.map((i) => ({
        productId: i.product_id,
        name: i.product_name,
        quantity: i.quantity,
      }))
    );
    navigate("/cart");
  };

  const handleCancelOrder = async () => {
    if (!bundle || !user) return;
    setCancelling(true);
    try {
      await ordersService.cancelMyOrder(bundle.order.order_number, user.id);
      setCancelOpen(false);
      showToast("Order cancelled.", "success");
      await loadOrder();
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-4">
        <Skeleton className="h-32 w-full" />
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
          description="This order could not be found in your account."
          action={
            <Link to="/account/orders">
              <Button variant="primary">Back to My Orders</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { order, items, history } = bundle;
  const currentStepIdx = STEPS.findIndex((s) => s.status === order.status);
  const helpUrl = buildWhatsappGreetingUrl(
    settings.whatsapp_number,
    `Assalam-o-Alaikum Zafar Medical Store, I need help with my order ${order.order_number}.`
  );

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-6 md:py-10 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/account/orders"
            className="text-xs font-semibold text-[#12805C] hover:underline"
          >
            ← Back to My Orders
          </Link>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="text-2xl font-bold text-[#14261F] tabular-nums">
              {order.order_number}
            </h1>
            <StatusPill status={order.status} />
          </div>
          <p className="text-xs text-[#5E7068] mt-0.5">
            Placed on {formatDateTimePK(order.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={handleReorder}>
            {t("orders.reorder")}
          </Button>
          {order.status === "pending" && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setCancelOpen(true)}
            >
              {t("orders.cancelOrder")}
            </Button>
          )}
        </div>
      </div>

      {/* Tracking Timeline */}
      {order.status !== "cancelled" && (
        <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <h2 className="text-sm font-semibold text-[#14261F] mb-4">
            Order tracking
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {STEPS.map((step, idx) => {
              const reached = currentStepIdx >= idx;
              return (
                <div key={step.status} className="flex items-center gap-2.5">
                  <span
                    className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      reached
                        ? "bg-[#12805C] text-white"
                        : "bg-[#EEF2F0] text-[#5E7068]"
                    }`}
                  >
                    {reached ? "✓" : idx + 1}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      reached ? "text-[#14261F]" : "text-[#5E7068]"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Items & Totals */}
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#14261F]">Items</h2>
          {order.requires_prescription && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#5E7068]">Prescription:</span>
              <StatusPill status={order.prescription_status} />
            </div>
          )}
        </div>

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
      </div>

      {/* Address & Updates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <h2 className="text-sm font-semibold text-[#14261F] mb-2">
            Delivery address
          </h2>
          <p className="text-sm font-medium text-[#14261F]">
            {order.customer_name}
          </p>
          <p className="text-xs text-[#5E7068]">{order.phone}</p>
          <p className="text-xs text-[#5E7068] mt-1">
            {order.address_line}
            {order.area ? `, ${order.area}` : ""}
            {order.city ? `, ${order.city}` : ""}
          </p>
        </div>

        <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <h2 className="text-sm font-semibold text-[#14261F] mb-2">
            Order history
          </h2>
          <ul className="flex flex-col gap-2 text-xs">
            {history.map((h) => (
              <li key={h.id} className="flex justify-between gap-2">
                <span className="text-[#14261F] font-medium">
                  {h.note || h.status.replace(/_/g, " ")}
                </span>
                <span className="text-[#5E7068] shrink-0">
                  {formatDateTimePK(h.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div>
        <a href={helpUrl} target="_blank" rel="noopener noreferrer">
          <Button variant="whatsapp">
            <span className="material-symbols-outlined text-[20px]">chat</span>
            {t("orders.needHelpWhatsapp")}
          </Button>
        </a>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancelOrder}
        loading={cancelling}
        title="Cancel order"
        message={`Cancel order ${order.order_number}? Stock will be restored and this order cannot be reopened.`}
        confirmLabel="Yes, cancel order"
      />
    </div>
  );
}
