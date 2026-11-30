import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Textarea } from "../../components/ui/Input";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatusPill } from "../../components/ui/StatusPill";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { formatDateTimePK, formatRs } from "../../lib/format";
import { buildWhatsappGreetingUrl } from "../../lib/whatsapp";
import { ordersService, type OrderDetailBundle } from "../../services/ordersService";
import { prescriptionsService } from "../../services/prescriptionsService";
import type { OrderStatus, PaymentStatus } from "../../types/database";

export default function AdminOrderDetailsPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { showToast } = useToast();

  const [bundle, setBundle] = useState<OrderDetailBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [internalNotes, setInternalNotes] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const loadOrder = async () => {
    if (!orderNumber) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await ordersService.adminGetOrder(orderNumber);
      setBundle(data);
      setInternalNotes(data?.order.internal_notes || "");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [orderNumber]);

  const handleStatusChange = async (nextStatus: OrderStatus) => {
    if (!bundle) return;
    try {
      await ordersService.adminUpdateOrderStatus(bundle.order.id, nextStatus);
      showToast("Order status updated.", "success");
      await loadOrder();
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handlePaymentStatusChange = async (next: PaymentStatus) => {
    if (!bundle) return;
    try {
      await ordersService.adminSetPaymentStatus(bundle.order.id, next);
      showToast("Payment status updated.", "success");
      await loadOrder();
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handleReviewRx = async (decision: "approved" | "rejected") => {
    if (!bundle?.prescription) return;
    try {
      await prescriptionsService.adminReviewPrescription(
        bundle.prescription.id,
        decision
      );
      showToast(`Prescription ${decision}.`, "success");
      await loadOrder();
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handleSaveNotes = async () => {
    if (!bundle) return;
    setSavingNote(true);
    try {
      await ordersService.adminSaveInternalNote(bundle.order.id, internalNotes);
      showToast("Internal notes saved.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSavingNote(false);
    }
  };

  if (loading) {
    return <Skeleton className="h-72 w-full" />;
  }

  if (!bundle) {
    return (
      <EmptyState
        icon="receipt_long"
        title="Order not found"
        description="Check the order number and try again."
        action={
          <Link to="/admin/orders">
            <Button variant="primary">Back to Orders</Button>
          </Link>
        }
      />
    );
  }

  const { order, items, history, prescription, prescriptionFiles } = bundle;
  const whatsappUrl = buildWhatsappGreetingUrl(
    order.phone.replace(/^0/, "92"),
    `Assalam-o-Alaikum ${order.customer_name}, regarding your Zafar Medical Store order ${order.order_number}:`
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/admin/orders"
            className="text-xs font-semibold text-[#12805C] hover:underline"
          >
            ← Back to Orders
          </Link>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="text-2xl font-bold text-[#14261F] tabular-nums">
              {order.order_number}
            </h1>
            <StatusPill status={order.status} />
          </div>
          <p className="text-xs text-[#5E7068]">
            Placed on {formatDateTimePK(order.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={order.status}
            onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}
            aria-label="Order status"
            className="h-10 rounded-[10px] border border-[#D8E5DE] bg-white px-3 text-sm font-medium text-[#14261F]"
          >
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="out_for_delivery">Out for delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Button variant="outline" onClick={() => window.print()}>
            <span className="material-symbols-outlined text-[18px]">print</span>
            Print invoice
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Items */}
          <section className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
            <h2 className="text-base font-semibold text-[#14261F] mb-3">
              Order items
            </h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#D8E5DE] text-xs text-[#5E7068]">
                  <th className="py-2 text-start font-semibold">Item</th>
                  <th className="py-2 text-end font-semibold">Unit</th>
                  <th className="py-2 text-end font-semibold">Qty</th>
                  <th className="py-2 text-end font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E5DE]">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 font-medium text-[#14261F]">
                      {item.product_name}
                      {item.requires_prescription && (
                        <span className="ms-2 text-[11px] font-semibold text-[#D64545]">
                          Rx
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-end tabular-nums">
                      {formatRs(item.unit_price)}
                    </td>
                    <td className="py-2.5 text-end tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="py-2.5 text-end font-semibold tabular-nums">
                      {formatRs(item.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-[#D8E5DE] mt-3 pt-3 flex flex-col gap-1.5 text-sm max-w-xs ms-auto">
              <div className="flex justify-between">
                <span className="text-[#5E7068]">Subtotal</span>
                <span className="tabular-nums">{formatRs(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5E7068]">Delivery</span>
                <span className="tabular-nums">
                  {order.delivery_fee === 0
                    ? "Free"
                    : formatRs(order.delivery_fee)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-base text-[#14261F] pt-1 border-t border-[#D8E5DE]">
                <span>Total</span>
                <span className="tabular-nums">{formatRs(order.total)}</span>
              </div>
            </div>
          </section>

          {/* Prescription Section */}
          {order.requires_prescription && (
            <section className="no-print bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#14261F]">
                  Prescription review
                </h2>
                <StatusPill status={order.prescription_status} />
              </div>

              {prescriptionFiles.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {prescriptionFiles.map((file) => (
                    <div
                      key={file.id}
                      className="rounded-[10px] border border-[#D8E5DE] bg-[#F6F9F7] p-3 flex flex-col gap-2"
                    >
                      {file.signed_url && !file.mime_type?.includes("pdf") ? (
                        <img
                          src={file.signed_url}
                          alt={file.file_name || "Prescription"}
                          referrerPolicy="no-referrer"
                          className="h-44 w-full object-contain rounded-[8px] bg-white"
                        />
                      ) : (
                        <div className="h-24 flex items-center justify-center text-xs text-[#5E7068]">
                          {file.file_name || "Prescription attachment"}
                        </div>
                      )}
                      <p className="text-xs font-medium text-[#14261F] truncate">
                        {file.file_name || file.file_path}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {prescription && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleReviewRx("approved")}
                  >
                    Approve prescription
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleReviewRx("rejected")}
                  >
                    Reject prescription
                  </Button>
                </div>
              )}
            </section>
          )}

          {/* Internal Notes & Activity Log */}
          <section className="no-print bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-4">
            <h2 className="text-base font-semibold text-[#14261F]">
              Internal notes &amp; activity log
            </h2>
            <Textarea
              rows={3}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Staff notes (not visible to customer)..."
            />
            <div>
              <Button
                variant="outline"
                size="sm"
                loading={savingNote}
                onClick={handleSaveNotes}
              >
                Save note
              </Button>
            </div>
            <ul className="border-t border-[#D8E5DE] pt-3 flex flex-col gap-2 text-xs">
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
          </section>
        </div>

        {/* Right Column: Customer & Payment */}
        <div className="flex flex-col gap-6">
          <section className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-3">
            <h2 className="text-base font-semibold text-[#14261F]">Customer</h2>
            <div>
              <p className="text-sm font-semibold text-[#14261F]">
                {order.customer_name}
              </p>
              <p className="text-sm text-[#5E7068] tabular-nums">{order.phone}</p>
              <p className="text-xs text-[#5E7068] mt-1">
                {order.address_line}
                {order.area ? `, ${order.area}` : ""}
                {order.city ? `, ${order.city}` : ""}
              </p>
              {order.delivery_notes && (
                <p className="text-xs text-[#946800] mt-2">
                  Note: {order.delivery_notes}
                </p>
              )}
            </div>
            <div className="no-print flex flex-wrap gap-2 pt-2">
              <a href={`tel:${order.phone}`}>
                <Button variant="outline" size="sm">
                  <span className="material-symbols-outlined text-[16px]">
                    call
                  </span>
                  Call
                </Button>
              </a>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="whatsapp" size="sm">
                  <span className="material-symbols-outlined text-[16px]">
                    chat
                  </span>
                  WhatsApp
                </Button>
              </a>
            </div>
          </section>

          <section className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-3">
            <h2 className="text-base font-semibold text-[#14261F]">Payment</h2>
            <p className="text-sm text-[#5E7068] capitalize">
              Method: {order.payment_method.replace(/_/g, " ")}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#5E7068]">Payment status</span>
              <select
                value={order.payment_status}
                onChange={(e) =>
                  handlePaymentStatusChange(e.target.value as PaymentStatus)
                }
                aria-label="Payment status"
                className="h-9 rounded-[8px] border border-[#D8E5DE] bg-white px-2 text-xs font-medium text-[#14261F]"
              >
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
