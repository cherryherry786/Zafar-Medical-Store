import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatusPill } from "../../components/ui/StatusPill";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { formatDatePK, formatRs } from "../../lib/format";
import { ordersService } from "../../services/ordersService";
import type { Order } from "../../types/database";

type OrderFilter = "all" | "active" | "delivered" | "cancelled";

export default function MyOrdersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { reorderItems } = useCart();
  const { showToast } = useToast();

  const [filter, setFilter] = useState<OrderFilter>("all");
  const [orders, setOrders] = useState<(Order & { items_count: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    ordersService
      .listMyOrders(user.id, filter)
      .then(setOrders)
      .catch((err) => showToast(toFriendlyError(err).message, "error"))
      .finally(() => setLoading(false));
  }, [user, filter, showToast]);

  const handleReorder = async (orderNumber: string, orderId: string) => {
    if (!user) return;
    setReorderingId(orderId);
    try {
      const detail = await ordersService.getMyOrder(orderNumber, user.id);
      if (!detail) return;
      await reorderItems(
        detail.items.map((i) => ({
          productId: i.product_id,
          name: i.product_name,
          quantity: i.quantity,
        }))
      );
      navigate("/cart");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setReorderingId(null);
    }
  };

  const tabs: { id: OrderFilter; label: string }[] = [
    { id: "all", label: t("orders.all") },
    { id: "active", label: t("orders.active") },
    { id: "delivered", label: t("orders.delivered") },
    { id: "cancelled", label: t("orders.cancelled") },
  ];

  return (
    <div className="max-w-[960px] mx-auto px-4 md:px-6 py-6 md:py-10 flex flex-col gap-6">
      <h1 className="text-2xl md:text-3xl font-bold text-[#14261F]">
        {t("orders.myOrdersTitle")}
      </h1>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
              filter === tab.id
                ? "bg-[#12805C] text-white border-[#12805C]"
                : "bg-white text-[#14261F] border-[#D8E5DE] hover:border-[#12805C]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon="receipt_long"
          title={t("orders.emptyTitle")}
          description={t("orders.emptyDesc")}
          action={
            <Link to="/shop">
              <Button variant="primary">{t("cart.startShopping")}</Button>
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-[#D8E5DE] rounded-[12px] p-4 md:p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-base font-bold text-[#14261F] tabular-nums">
                    {order.order_number}
                  </span>
                  <StatusPill status={order.status} />
                </div>
                <p className="text-xs text-[#5E7068]">
                  {formatDatePK(order.created_at)} ·{" "}
                  <span className="tabular-nums">{order.items_count}</span> item(s)
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3">
                <span className="text-base font-bold text-[#14261F] tabular-nums">
                  {formatRs(order.total)}
                </span>
                <div className="flex items-center gap-2">
                  <Link to={`/account/orders/${order.order_number}`}>
                    <Button variant="outline" size="sm">
                      {t("orders.viewDetails")}
                    </Button>
                  </Link>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={reorderingId === order.id}
                    onClick={() => handleReorder(order.order_number, order.id)}
                  >
                    {t("orders.reorder")}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
