export function ProductCardSkeleton() {
  return (
    <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-4 flex flex-col gap-3 animate-pulse">
      <div className="aspect-[4/3] w-full rounded-[10px] bg-[#E6F4EE]" />
      <div className="h-3 w-20 rounded bg-[#E6F4EE]" />
      <div className="h-5 w-3/4 rounded bg-[#E6F4EE]" />
      <div className="h-5 w-1/3 rounded bg-[#E6F4EE]" />
      <div className="h-10 w-full rounded-[10px] bg-[#E6F4EE] mt-1" />
    </div>
  );
}

export function TableRowSkeleton({ cols = 5 }: { cols?: number }) {
  return (
    <tr className="animate-pulse border-b border-[#D8E5DE]">
      {Array.from({ length: cols }).map((_, idx) => (
        <td key={idx} className="py-3.5 px-4">
          <div className="h-4 w-full max-w-[120px] rounded bg-[#E6F4EE]" />
        </td>
      ))}
    </tr>
  );
}

export function Skeleton({ className = "h-24 w-full" }: { className?: string }) {
  return (
    <div
      className={`rounded-[12px] bg-[#E6F4EE] animate-pulse ${className}`}
    />
  );
}

