import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatusPill } from "../../components/ui/StatusPill";
import { useToast } from "../../contexts/ToastContext";
import { useDebounce } from "../../hooks/useDebounce";
import { downloadCsv } from "../../lib/csv";
import { toFriendlyError } from "../../lib/errors";
import { formatDatePK, formatRs } from "../../lib/format";
import { profilesService } from "../../services/profilesService";
import type { AdminCustomerRow, Order } from "../../types/database";

export default function AdminCustomersPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<AdminCustomerRow | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      setCustomers(await profilesService.adminListCustomers(debouncedSearch));
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [debouncedSearch]);

  const openCustomer = async (cust: AdminCustomerRow) => {
    setSelected(cust);
    setLoadingOrders(true);
    try {
      setCustomerOrders(await profilesService.adminGetCustomerOrders(cust.id));
    } catch {
      setCustomerOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  const toggleBlock = async (cust: AdminCustomerRow) => {
    try {
      await profilesService.adminSetBlocked(cust.id, !cust.is_blocked);
      showToast(
        cust.is_blocked ? "Customer unblocked." : "Customer blocked.",
        "success"
      );
      setSelected((prev) =>
        prev && prev.id === cust.id
          ? { ...prev, is_blocked: !cust.is_blocked }
          : prev
      );
      await loadCustomers();
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handleExport = () => {
    downloadCsv(
      `zafar-customers-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Name", "Phone", "Email", "Joined", "Orders", "Total Spent (Rs)", "Status"],
      customers.map((c) => [
        c.full_name,
        c.phone || "",
        c.email,
        formatDatePK(c.created_at),
        c.orders_count,
        c.total_spent,
        c.is_blocked ? "Blocked" : "Active",
      ])
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14261F]">Customers</h1>
          <p className="text-sm text-[#5E7068]">
            View registered customers, order totals, and account status.
          </p>
        </div>
        <Button variant="outline" onClick={handleExport}>
          <span className="material-symbols-outlined text-[18px]">download</span>
          Export CSV
        </Button>
      </div>

      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-4">
        <Input
          placeholder="Search customer by name, phone, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : customers.length === 0 ? (
        <EmptyState
          icon="group"
          title="No customers found"
          description="Registered customers will appear here."
        />
      ) : (
        <div className="bg-white border border-[#D8E5DE] rounded-[12px] overflow-x-auto shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <table className="w-full text-sm text-start">
            <thead className="bg-[#F6F9F7] border-b border-[#D8E5DE] text-xs text-[#5E7068]">
              <tr>
                <th className="px-4 py-3 text-start font-semibold">Name</th>
                <th className="px-4 py-3 text-start font-semibold">Phone</th>
                <th className="px-4 py-3 text-start font-semibold">Email</th>
                <th className="px-4 py-3 text-start font-semibold">Joined</th>
                <th className="px-4 py-3 text-end font-semibold">Orders</th>
                <th className="px-4 py-3 text-end font-semibold">Total spent</th>
                <th className="px-4 py-3 text-start font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8E5DE]">
              {customers.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => openCustomer(c)}
                  className="hover:bg-[#F6F9F7] cursor-pointer"
                >
                  <td className="px-4 py-3 font-semibold text-[#14261F]">
                    {c.full_name}
                  </td>
                  <td className="px-4 py-3 text-[#5E7068] tabular-nums">
                    {c.phone || "—"}
                  </td>
                  <td className="px-4 py-3 text-[#5E7068]">{c.email}</td>
                  <td className="px-4 py-3 text-xs text-[#5E7068]">
                    {formatDatePK(c.created_at)}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {c.orders_count}
                  </td>
                  <td className="px-4 py-3 text-end font-semibold text-[#14261F] tabular-nums">
                    {formatRs(c.total_spent)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={c.is_blocked ? "blocked" : "active"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Slide-over Customer Detail Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selected.full_name}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white h-full p-6 overflow-y-auto shadow-2xl flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#D8E5DE] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#14261F]">
                  {selected.full_name}
                </h2>
                <p className="text-xs text-[#5E7068]">{selected.email}</p>
                <p className="text-xs text-[#5E7068] tabular-nums">
                  {selected.phone || "No phone"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close drawer"
                className="h-8 w-8 rounded-[8px] flex items-center justify-center text-[#5E7068] hover:bg-[#E6F4EE]"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <div className="flex items-center justify-between">
              <StatusPill
                status={selected.is_blocked ? "blocked" : "active"}
              />
              <Button
                variant={selected.is_blocked ? "primary" : "danger"}
                size="sm"
                onClick={() => toggleBlock(selected)}
              >
                {selected.is_blocked ? "Unblock customer" : "Block customer"}
              </Button>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#14261F] mb-3">
                Order history
              </h3>
              {loadingOrders ? (
                <p className="text-xs text-[#5E7068]">Loading orders...</p>
              ) : customerOrders.length === 0 ? (
                <p className="text-xs text-[#5E7068]">No orders placed yet.</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {customerOrders.map((ord) => (
                    <li
                      key={ord.id}
                      className="rounded-[10px] border border-[#D8E5DE] p-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <Link
                          to={`/admin/orders/${ord.order_number}`}
                          className="font-bold text-[#12805C] hover:underline tabular-nums"
                        >
                          {ord.order_number}
                        </Link>
                        <p className="text-[#5E7068]">
                          {formatDatePK(ord.created_at)}
                        </p>
                      </div>
                      <div className="text-end flex flex-col items-end gap-1">
                        <span className="font-semibold text-[#14261F] tabular-nums">
                          {formatRs(ord.total)}
                        </span>
                        <StatusPill status={ord.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
