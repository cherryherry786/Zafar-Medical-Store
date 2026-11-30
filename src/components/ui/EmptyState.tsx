import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({
  icon = "inventory_2",
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-8 md:p-12 text-center flex flex-col items-center gap-3 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
      <div className="h-14 w-14 rounded-full bg-[#E6F4EE] text-[#12805C] flex items-center justify-center">
        <span className="material-symbols-outlined text-[28px]">{icon}</span>
      </div>
      <h3 className="text-lg font-semibold text-[#14261F]">{title}</h3>
      {description && (
        <p className="text-sm text-[#5E7068] max-w-md">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
