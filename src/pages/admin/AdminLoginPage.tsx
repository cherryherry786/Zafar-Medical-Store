import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Logo } from "../../components/ui/Logo";
import { useAuth } from "../../contexts/AuthContext";
import { toFriendlyError } from "../../lib/errors";
import { loginSchema } from "../../lib/validators";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { signIn, signOut } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError("Wrong email or password.");
      return;
    }

    setSubmitting(true);
    try {
      const prof = await signIn(parsed.data.email, parsed.data.password);
      if (prof.role !== "admin") {
        await signOut();
        setError("This account is not an admin account.");
        return;
      }
      navigate("/admin", { replace: true });
    } catch (err) {
      const friendly = toFriendlyError(err).message;
      setError(
        friendly.includes("Email or password")
          ? "Wrong email or password."
          : friendly
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9F7] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#D8E5DE] rounded-[12px] p-6 md:p-8 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
        <div className="flex flex-col items-center text-center mb-6">
          <Logo to="/admin/login" />
          <h1 className="text-xl font-bold text-[#14261F] mt-4">Admin panel</h1>
          <p className="text-sm text-[#5E7068] mt-1">
            Sign in with your store administrator account.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-[10px] border border-[#F5BDBD] bg-[#FDECEC] px-3.5 py-2.5 text-sm text-[#D64545]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Admin email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@example.com"
            required
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-login-password"
              className="text-sm font-medium text-[#14261F]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-[10px] border border-[#D8E5DE] bg-white ps-3.5 pe-11 text-sm text-[#14261F] focus:border-[#12805C] focus:outline-none focus:ring-2 focus:ring-[#12805C]/20"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                title={showPassword ? "Hide password" : "Show password"}
                className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[8px] text-[#5E7068] transition-colors hover:bg-[#E6F4EE] hover:text-[#12805C] focus:outline-none focus:ring-2 focus:ring-[#12805C]/30"
              >
                {showPassword ? (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <path d="M3 3l18 18" />
                    <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                    <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 8.8 4.6 9.8 6.2a1.5 1.5 0 0 1 0 1.6 17 17 0 0 1-3.1 3.6" />
                    <path d="M6.2 6.2a17.6 17.6 0 0 0-4 5 1.5 1.5 0 0 0 0 1.6C3.2 14.4 6.8 19 12 19a10 10 0 0 0 3.1-.5" />
                  </svg>
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <path d="M2.2 12s3.6-7 9.8-7 9.8 7 9.8 7-3.6 7-9.8 7-9.8-7-9.8-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full mt-1"
          >
            Log in to Admin
          </Button>
        </form>

        <div className="text-center mt-5">
          <Link
            to="/"
            className="text-xs font-medium text-[#5E7068] hover:text-[#12805C]"
          >
            ← Back to storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
