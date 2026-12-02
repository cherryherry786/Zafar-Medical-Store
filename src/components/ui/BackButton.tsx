import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BackButtonProps {
  fallbackPath?: string;
  className?: string;
}

export function BackButton({
  fallbackPath = "/",
  className = "",
}: BackButtonProps) {
  const navigate = useNavigate();

  const goBack = () => {
    const historyIndex = window.history.state?.idx;
    if (typeof historyIndex === "number" && historyIndex > 0) {
      navigate(-1);
    } else {
      navigate(fallbackPath);
    }
  };

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Go back"
      className={`inline-flex items-center justify-center gap-2 h-10 px-3 rounded-[10px] border border-[#D8E5DE] bg-white text-sm font-semibold text-[#14261F] hover:bg-[#E6F4EE] hover:text-[#0B5D43] transition-colors ${className}`}
    >
      <ArrowLeft size={18} aria-hidden="true" />
      <span>Back</span>
    </button>
  );
}
