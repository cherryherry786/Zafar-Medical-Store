import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatusPill } from "../../components/ui/StatusPill";
import { downloadCsv } from "../../lib/csv";
import { formatDatePK, formatRs, formatShortExpiry } from "../../lib/format";
import { adminService } from "../../services/adminService";
import type { AdminDashboardStats, Order, Product } from "../../types/database";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [lowStockOrExpiry, setLowStockOrExpiry] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboardStats()
      .then((res) => {
        setStats(res.stats);
        setRecentOrders(res.recentOrders);
        setLowStockOrExpiry(res.lowStockOrExpiry);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadReport = () => {
    if (!stats) return;
    downloadCsv(
      `zafar-daily-report-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Metric", "Value"],
      [
        ["Today's orders", stats.orders_today],
        ["Pending orders", stats.pending_orders],
        ["Today's sales (Rs)", stats.sales_today],
        ["Low-stock items", stats.low_stock_count],
        ["Pending prescriptions", stats.pending_prescriptions],
        ["Near-expiry items", stats.near_expiry_count],
      ]
    );
  };

  if (loading || !stats) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const maxDaySales = Math.max(
    1,
    ...stats.sales_last_7_days.map((d) => d.total)
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14261F]">Dashboard</h1>
          <p className="text-sm text-[#5E7068]">
            Store orders, sales, and stock overview.
          </p>
        </div>
        <Button variant="outline" onClick={handleDownloadReport}>
          <span className="material-symbols-outlined text-[18px]">download</span>
          Download daily report
        </Button>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Today's orders",
            value: String(stats.orders_today),
            icon: "receipt_long",
            tone: "text-[#12805C] bg-[#E6F4EE]",
          },
          {
            label: "Pending orders",
            value: String(stats.pending_orders),
            icon: "schedule",
            tone: "text-[#946800] bg-[#FFF6DB]",
          },
          {
            label: "Today's sales",
            value: formatRs(stats.sales_today),
            icon: "payments",
            tone: "text-[#12805C] bg-[#E6F4EE]",
          },
          {
            label: "Low-stock items",
            value: String(stats.low_stock_count),
            icon: "inventory_2",
            tone: "text-[#D64545] bg-[#FDECEC]",
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex items-start justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium text-[#5E7068]">{card.label}</p>
              <p className="text-2xl font-bold text-[#14261F] mt-1 tabular-nums">
                {card.value}
              </p>
            </div>
            <span
              className={`h-10 w-10 rounded-[10px] flex items-center justify-center shrink-0 ${card.tone}`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {card.icon}
              </span>
            </span>
          </div>
        ))}
      </div>

      {/* Prescriptions Queue Alert + 7-Day Sales Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <h2 className="text-base font-semibold text-[#14261F] mb-4">
            Sales (last 7 days)
          </h2>
          <div className="h-48 flex items-end gap-2 sm:gap-4 pt-4">
            {stats.sales_last_7_days.map((day, idx) => {
              const pct =
                day.total <= 0
                  ? 0
                  : Math.max(8, Math.round((day.total / maxDaySales) * 100));
              return (
                <div
                  key={`${day.date}-${idx}`}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-[11px] font-medium text-[#5E7068] tabular-nums">
                    {day.total > 0 ? formatRs(day.total) : "Rs 0"}
                  </span>
                  <div className="w-full max-w-[44px] bg-[#E6F4EE] rounded-t-[8px] flex items-end h-32 overflow-hidden">
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full bg-[#12805C] rounded-t-[8px] transition-all"
                    />
                  </div>
                  <span className="text-xs font-medium text-[#14261F]">
                    {day.date}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col justify-between gap-4">
          <div>
            <span className="h-10 w-10 rounded-[10px] bg-[#FFF6DB] text-[#946800] flex items-center justify-center mb-3">
              <span className="material-symbols-outlined text-[22px]">
                clinical_notes
              </span>
            </span>
            <h2 className="text-base font-semibold text-[#14261F]">
              Prescription review queue
            </h2>
            <p className="text-sm text-[#5E7068] mt-1">
              <span className="font-bold text-[#14261F] tabular-nums">
                {stats.pending_prescriptions}
              </span>{" "}
              prescription(s) waiting for review.
            </p>
          </div>
          <Link to="/admin/prescriptions">
            <Button variant="primary" className="w-full">
              Review now
            </Button>
          </Link>
        </div>
      </div>

      {/* Recent Orders + Low Stock / Near Expiry */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#14261F]">
              Recent orders
            </h2>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-[#12805C] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead>
                <tr className="border-b border-[#D8E5DE] text-xs text-[#5E7068]">
                  <th className="py-2 text-start font-semibold">Order</th>
                  <th className="py-2 text-start font-semibold">Customer</th>
                  <th className="py-2 text-start font-semibold">Date</th>
                  <th className="py-2 text-start font-semibold">Total</th>
                  <th className="py-2 text-start font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E5DE]">
                {recentOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-2.5 font-semibold text-[#12805C] tabular-nums">
                      <Link
                        to={`/admin/orders/${ord.order_number}`}
                        className="hover:underline"
                      >
                        {ord.order_number}
                      </Link>
                    </td>
                    <td className="py-2.5 text-[#14261F]">{ord.customer_name}</td>
                    <td className="py-2.5 text-xs text-[#5E7068]">
                      {formatDatePK(ord.created_at)}
                    </td>
                    <td className="py-2.5 font-semibold text-[#14261F] tabular-nums">
                      {formatRs(ord.total)}
                    </td>
                    <td className="py-2.5">
                      <StatusPill status={ord.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#14261F]">
              Low stock &amp; near expiry
            </h2>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-[#12805C] hover:underline"
            >
              Manage
            </Link>
          </div>
          {lowStockOrExpiry.length === 0 ? (
            <p className="text-sm text-[#5E7068]">All stock levels look healthy.</p>
          ) : (
            <ul className="divide-y divide-[#D8E5DE]">
              {lowStockOrExpiry.map((prod) => (
                <li
                  key={prod.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-sm"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/admin/products/${prod.id}/edit`}
                      className="font-medium text-[#14261F] hover:text-[#12805C] truncate block"
                    >
                      {prod.name}
                    </Link>
                    <p className="text-xs text-[#5E7068]">
                      Expiry: {formatShortExpiry(prod.expiry_date)}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums shrink-0 ${
                      prod.stock_qty === 0
                        ? "text-[#D64545]"
                        : "text-[#E0A100]"
                    }`}
                  >
                    {prod.stock_qty} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
