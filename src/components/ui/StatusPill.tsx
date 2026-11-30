interface StatusPillProps {
  status: string;
}

const LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  new: "New",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  needs_clarification: "Need clarification",
  not_required: "Not required",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
  active: "Active",
  blocked: "Blocked",
};

const STYLES: Record<string, string> = {
  pending: "bg-[#FFF6DB] text-[#946800] border border-[#F3DC8D]",
  new: "bg-[#FFF6DB] text-[#946800] border border-[#F3DC8D]",
  under_review: "bg-[#FFF6DB] text-[#946800] border border-[#F3DC8D]",
  needs_clarification: "bg-[#FFF6DB] text-[#946800] border border-[#F3DC8D]",
  confirmed: "bg-[#E6F4EE] text-[#12805C] border border-[#BCE2D2]",
  approved: "bg-[#E6F4EE] text-[#12805C] border border-[#BCE2D2]",
  active: "bg-[#E6F4EE] text-[#12805C] border border-[#BCE2D2]",
  out_for_delivery: "bg-[#0B5D43] text-white",
  delivered: "bg-[#12805C] text-white",
  paid: "bg-[#12805C] text-white",
  cancelled: "bg-[#FDECEC] text-[#D64545] border border-[#F5BDBD]",
  rejected: "bg-[#FDECEC] text-[#D64545] border border-[#F5BDBD]",
  failed: "bg-[#FDECEC] text-[#D64545] border border-[#F5BDBD]",
  blocked: "bg-[#FDECEC] text-[#D64545] border border-[#F5BDBD]",
  refunded: "bg-[#EEF2F0] text-[#5E7068]",
  not_required: "bg-[#EEF2F0] text-[#5E7068]",
};

export function StatusPill({ status }: StatusPillProps) {
  const key = status.toLowerCase();
  const label = LABELS[key] || status.replace(/_/g, " ");
  const style = STYLES[key] || "bg-[#EEF2F0] text-[#5E7068]";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${style}`}
    >
      {label}
    </span>
  );
}
