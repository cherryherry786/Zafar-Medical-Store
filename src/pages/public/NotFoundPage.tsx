import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-8 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col items-center gap-4">
        <span className="h-14 w-14 rounded-full bg-[#E6F4EE] text-[#12805C] flex items-center justify-center">
          <span className="material-symbols-outlined text-[30px]">
            search_off
          </span>
        </span>
        <h1 className="text-2xl font-bold text-[#14261F]">Page not found</h1>
        <p className="text-sm text-[#5E7068]">
          The page you are looking for could not be found.
        </p>
        <div className="flex gap-3 pt-2">
          <Link to="/">
            <Button variant="primary">Back to Home</Button>
          </Link>
          <Link to="/shop">
            <Button variant="outline">Browse Shop</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
