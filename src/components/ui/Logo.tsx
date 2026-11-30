import { Link } from "react-router-dom";

interface LogoProps {
  to?: string;
  lightText?: boolean;
  subtitle?: string;
}

export function Logo({ to = "/", lightText = false, subtitle }: LogoProps) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0"
    >
      <span className="h-8 w-8 sm:h-9 sm:w-9 rounded-[9px] sm:rounded-[10px] bg-[#12805C] flex items-center justify-center text-white shrink-0 shadow-xs">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={`text-sm sm:text-lg font-bold tracking-tight ${
            lightText ? "text-white" : "text-[#14261F]"
          }`}
        >
          Zafar Medical Store
        </span>
        {subtitle && (
          <span
            className={`text-[11px] font-medium ${
              lightText ? "text-white/80" : "text-[#5E7068]"
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}
