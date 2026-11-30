import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Pagination } from "../../components/ui/Pagination";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatusPill } from "../../components/ui/StatusPill";
import { ADMIN_PAGE_SIZE } from "../../config/constants";
import { useToast } from "../../contexts/ToastContext";
import { useDebounce } from "../../hooks/useDebounce";
import { downloadCsv } from "../../lib/csv";
import { toFriendlyError } from "../../lib/errors";
import { formatDatePK, formatRs } from "../../lib/format";
import { ordersService } from "../../services/ordersService";
import type { Order, OrderStatus } from "../../types/database";

const STATUS_TABS: { id: OrderStatus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "out_for_delivery", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialStatus = (searchParams.get("status") || "all") as OrderStatus | "all";
  const [status, setStatus] = useState<OrderStatus | "all">(initialStatus);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);

  const [orders, setOrders] = useState<(Order & { items_count: number })[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await ordersService.adminListOrders(
        { status, q: debouncedSearch || undefined, date: date || undefined },
        page
      );
      setOrders(res.items);
      setTotal(res.total);
      setCounts(res.counts);
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [status, debouncedSearch, date, page]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await ordersService.adminUpdateOrderStatus(orderId, nextStatus);
      showToast("Order status updated.", "success");
      await loadOrders();
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `zafar-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Order Number", "Customer", "Phone", "Date", "Items", "Total (Rs)", "Status", "Payment"],
      orders.map((o) => [
        o.order_number,
        o.customer_name,
        o.phone,
        formatDatePK(o.created_at),
        o.items_count,
        o.total,
        o.status,
        o.payment_method,
      ])
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14261F]">Orders</h1>
          <p className="text-sm text-[#5E7068]">
            Review, confirm, and track customer orders.
          </p>
        </div>
        <Button variant="outline" onClick={handleExportCsv}>
          <span className="material-symbols-outlined text-[18px]">download</span>
          Export CSV
        </Button>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setStatus(tab.id);
              setPage(1);
              setSearchParams(tab.id === "all" ? {} : { status: tab.id });
            }}
            className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
              status === tab.id
                ? "bg-[#12805C] text-white border-[#12805C]"
                : "bg-white text-[#14261F] border-[#D8E5DE] hover:border-[#12805C]"
            }`}
          >
            {tab.label}{" "}
            <span className="tabular-nums opacity-80">
              ({counts[tab.id] ?? 0})
            </span>
          </button>
        ))}
      </div>

      {/* Search & Date Filter */}
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <Input
            placeholder="Search order number, customer name, or phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : orders.length === 0 ? (
        <EmptyState
          icon="receipt_long"
          title="No orders in this tab yet."
          description="Try selecting a different status tab or clearing your search."
        />
      ) : (
        <>
          <div className="hidden md:block bg-white border border-[#D8E5DE] rounded-[12px] overflow-hidden shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F6F9F7] border-b border-[#D8E5DE] text-xs text-[#5E7068]">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">Order</th>
                  <th className="px-4 py-3 text-start font-semibold">Customer</th>
                  <th className="px-4 py-3 text-start font-semibold">Date</th>
                  <th className="px-4 py-3 text-start font-semibold">Total</th>
                  <th className="px-4 py-3 text-start font-semibold">Status</th>
                  <th className="px-4 py-3 text-end font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E5DE]">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="px-4 py-3">
                      <Link
                        to={`/admin/orders/${ord.order_number}`}
                        className="font-bold text-[#12805C] hover:underline tabular-nums"
                      >
                        {ord.order_number}
                      </Link>
                      {ord.requires_prescription && (
                        <span className="ms-2 text-[11px] font-semibold text-[#D64545]">
                          Rx
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#14261F]">
                        {ord.customer_name}
                      </p>
                      <p className="text-xs text-[#5E7068]">{ord.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5E7068]">
                      {formatDatePK(ord.created_at)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#14261F] tabular-nums">
                      {formatRs(ord.total)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={ord.status}
                        onChange={(e) =>
                          handleStatusChange(ord.id, e.target.value as OrderStatus)
                        }
                        aria-label={`Change status for ${ord.order_number}`}
                        className="h-9 rounded-[8px] border border-[#D8E5DE] bg-white px-2 text-xs font-medium text-[#14261F]"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="out_for_delivery">Out for delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Link to={`/admin/orders/${ord.order_number}`}>
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden flex flex-col gap-3">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white border border-[#D8E5DE] rounded-[12px] p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#14261F] tabular-nums">
                    {ord.order_number}
                  </span>
                  <StatusPill status={ord.status} />
                </div>
                <p className="text-sm text-[#14261F]">
                  {ord.customer_name} · {ord.phone}
                </p>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold tabular-nums">
                    {formatRs(ord.total)}
                  </span>
                  <Link to={`/admin/orders/${ord.order_number}`}>
                    <Button variant="outline" size="sm">
                      View
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={page}
            pageSize={ADMIN_PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
