import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../ui/Button";
import { Link } from "react-router-dom";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="h-32 rounded-[12px] bg-[#E6F4EE] animate-pulse" />
      </div>
    );
  }

  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  return <>{children}</>;
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  if (loading) return null;
  if (user && profile) {
    return <Navigate to={profile.role === "admin" ? "/admin" : "/"} replace />;
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F9F7] flex items-center justify-center p-6">
        <div className="h-10 w-10 border-4 border-[#12805C] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (profile?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#F6F9F7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#D8E5DE] rounded-[12px] p-8 text-center shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <span className="material-symbols-outlined text-[40px] text-[#D64545] mb-3">
            gpp_bad
          </span>
          <h1 className="text-xl font-bold text-[#14261F] mb-2">
            Not authorised
          </h1>
          <p className="text-sm text-[#5E7068] mb-6">
            This area is restricted to store administrators.
          </p>
          <Link to="/">
            <Button variant="primary">Back to Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
