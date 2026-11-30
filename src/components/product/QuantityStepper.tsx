interface QuantityStepperProps {
  value: number;
  min?: number;
  max: number;
  onChange: (next: number) => void;
  label?: string;
}

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  label = "Quantity",
}: QuantityStepperProps) {
  return (
    <div className="inline-flex items-center border border-[#D8E5DE] rounded-[10px] bg-white h-10">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="h-full w-9 flex items-center justify-center text-[#14261F] hover:bg-[#E6F4EE] rounded-s-[9px] disabled:opacity-40"
      >
        <span className="material-symbols-outlined text-[18px]">remove</span>
      </button>
      <span className="w-10 text-center text-sm font-semibold text-[#14261F] tabular-nums">
        {value}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="h-full w-9 flex items-center justify-center text-[#14261F] hover:bg-[#E6F4EE] rounded-e-[9px] disabled:opacity-40"
      >
        <span className="material-symbols-outlined text-[18px]">add</span>
      </button>
    </div>
  );
}
