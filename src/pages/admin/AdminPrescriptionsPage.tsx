import { useEffect, useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Textarea } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatusPill } from "../../components/ui/StatusPill";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { formatDateTimePK } from "../../lib/format";
import { buildWhatsappGreetingUrl } from "../../lib/whatsapp";
import {
  prescriptionsService,
  type PrescriptionBundle,
} from "../../services/prescriptionsService";
import { storageService } from "../../services/storageService";
import type { PrescriptionStatus } from "../../types/database";

const FILTERS: { id: PrescriptionStatus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "new", label: "New" },
  { id: "approved", label: "Approved" },
  { id: "needs_clarification", label: "Need clarification" },
  { id: "rejected", label: "Rejected" },
];

export default function AdminPrescriptionsPage() {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<PrescriptionStatus | "all">(
    "all"
  );
  const [items, setItems] = useState<PrescriptionBundle[]>([]);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<PrescriptionBundle | null>(null);
  const [noteToCustomer, setNoteToCustomer] = useState("");
  const [fileUrls, setFileUrls] = useState<Record<string, string>>({});
  const [zoomed, setZoomed] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadPrescriptions = async () => {
    setLoading(true);
    try {
      const list = await prescriptionsService.adminListPrescriptions(
        statusFilter
      );
      setItems(list);
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrescriptions();
  }, [statusFilter]);

  const openModal = async (rx: PrescriptionBundle) => {
    setSelected(rx);
    setNoteToCustomer(rx.pharmacist_note || "");
    setZoomed(false);
    const urls: Record<string, string> = {};
    for (const f of rx.files) {
      urls[f.id] = await storageService
        .getSignedPrescriptionUrl(f.file_path, f.signed_url)
        .catch(() => f.signed_url || "");
    }
    setFileUrls(urls);
  };

  const handleReview = async (
    rxId: string,
    decision: Exclude<PrescriptionStatus, "new">,
    note?: string
  ) => {
    setSaving(true);
    try {
      await prescriptionsService.adminReviewPrescription(rxId, decision, note);
      showToast(`Prescription marked ${decision.replace(/_/g, " ")}.`, "success");
      setSelected(null);
      await loadPrescriptions();
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14261F]">Prescriptions</h1>
        <p className="text-sm text-[#5E7068]">
          Review uploaded customer prescriptions before confirming orders.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
              statusFilter === f.id
                ? "bg-[#12805C] text-white border-[#12805C]"
                : "bg-white text-[#14261F] border-[#D8E5DE] hover:border-[#12805C]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon="clinical_notes"
          title="No prescriptions in this queue"
          description="Uploaded prescriptions will appear here for pharmacist review."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((rx) => (
            <div
              key={rx.id}
              className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-12 w-12 rounded-[10px] bg-[#E6F4EE] text-[#12805C] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[24px]">
                      description
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#14261F] truncate">
                      {rx.customer_name}
                    </p>
                    <p className="text-xs text-[#5E7068] tabular-nums">
                      {rx.phone}
                    </p>
                    <p className="text-xs text-[#5E7068] mt-0.5">
                      {formatDateTimePK(rx.created_at)}
                      {rx.order_number ? ` · Order ${rx.order_number}` : ""}
                    </p>
                  </div>
                </div>
                <StatusPill status={rx.status} />
              </div>

              {rx.notes && (
                <p className="text-xs text-[#5E7068] bg-[#F6F9F7] rounded-[8px] px-3 py-2">
                  Customer note: {rx.notes}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#D8E5DE]">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openModal(rx)}
                >
                  Review ({rx.files.length})
                </Button>
                {rx.status === "new" && (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleReview(rx.id, "approved")}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleReview(rx.id, "rejected")}
                    >
                      Reject
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Prescription — ${selected?.customer_name || ""}`}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E7068]">
              <span>
                {selected.phone} · {selected.address_line || "No address"}
              </span>
              <StatusPill status={selected.status} />
            </div>

            {selected.files.map((f) => {
              const url = fileUrls[f.id] || f.signed_url;
              return (
                <div
                  key={f.id}
                  className="rounded-[10px] border border-[#D8E5DE] bg-[#F6F9F7] p-3 flex flex-col gap-2"
                >
                  {url && !f.mime_type?.includes("pdf") ? (
                    <div className="overflow-auto max-h-[360px]">
                      <img
                        src={url}
                        alt={f.file_name || "Prescription"}
                        referrerPolicy="no-referrer"
                        onClick={() => setZoomed((z) => !z)}
                        className={`mx-auto rounded-[8px] cursor-zoom-in transition-transform ${
                          zoomed ? "scale-150 origin-top" : "max-h-72 object-contain"
                        }`}
                      />
                    </div>
                  ) : (
                    <div className="py-6 text-center text-xs text-[#5E7068]">
                      File: {f.file_name || f.file_path}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#14261F]">
                      {f.file_name || f.file_path}
                    </span>
                    {url && !f.mime_type?.includes("pdf") && (
                      <button
                        type="button"
                        onClick={() => setZoomed((z) => !z)}
                        className="text-[#12805C] font-semibold"
                      >
                        {zoomed ? "Reset zoom" : "Zoom image"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            <Textarea
              label="Note to customer"
              rows={2}
              value={noteToCustomer}
              onChange={(e) => setNoteToCustomer(e.target.value)}
              placeholder="e.g., Clear photo received, order confirmed."
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D8E5DE]">
              <div className="flex flex-wrap gap-2">
                <a href={`tel:${selected.phone}`}>
                  <Button variant="outline" size="sm">
                    Call customer
                  </Button>
                </a>
                <a
                  href={buildWhatsappGreetingUrl(
                    selected.phone.replace(/^0/, "92"),
                    `Assalam-o-Alaikum ${selected.customer_name}, regarding your prescription at Zafar Medical Store:`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="whatsapp" size="sm">
                    Reply on WhatsApp
                  </Button>
                </a>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    handleReview(
                      selected.id,
                      "needs_clarification",
                      noteToCustomer
                    )
                  }
                >
                  Need clarification
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    handleReview(selected.id, "rejected", noteToCustomer)
                  }
                >
                  Reject
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={saving}
                  onClick={() =>
                    handleReview(selected.id, "approved", noteToCustomer)
                  }
                >
                  Approve
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
