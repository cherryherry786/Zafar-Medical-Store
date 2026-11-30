import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Logo } from "../../components/ui/Logo";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { loginSchema } from "../../lib/validators";

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signIn } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rawNext = searchParams.get("next") || "/";
  const safeNext = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = loginSchema.safeParse({ email, password, remember });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const prof = await signIn(parsed.data.email, parsed.data.password);
      showToast("Logged in successfully.", "success");
      if (prof.role === "admin" && safeNext === "/") {
        navigate("/admin", { replace: true });
      } else {
        navigate(safeNext, { replace: true });
      }
    } catch (err) {
      setFormError(toFriendlyError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-4 md:px-6 py-8 md:py-14">
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] overflow-hidden shadow-[0_2px_8px_rgba(20,38,31,0.06)] grid grid-cols-1 md:grid-cols-2">
        {/* Left Mint Info Panel */}
        <div className="bg-[#E6F4EE] p-6 md:p-10 flex flex-col justify-between gap-6">
          <div>
            <Logo />
            <h1 className="text-2xl font-bold text-[#14261F] mt-6">
              Welcome back
            </h1>
            <p className="text-sm text-[#5E7068] mt-2 leading-relaxed">
              Sign in to place orders, track deliveries, and view your uploaded
              prescriptions.
            </p>
          </div>

          <ul className="flex flex-col gap-3.5 text-sm text-[#14261F]">
            {[
              { icon: "medication", text: "Genuine medicines" },
              {
                icon: "verified_user",
                text: "Orders checked by our pharmacist",
              },
              { icon: "local_shipping", text: "Home delivery" },
            ].map((pt) => (
              <li key={pt.text} className="flex items-center gap-3">
                <span className="h-9 w-9 rounded-[10px] bg-white text-[#12805C] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">
                    {pt.icon}
                  </span>
                </span>
                <span className="font-medium">{pt.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Form */}
        <div className="p-6 md:p-10 flex flex-col justify-center">
          <h2 className="text-xl font-bold text-[#14261F] mb-1">Log in</h2>
          <p className="text-sm text-[#5E7068] mb-6">
            Enter your email and password to continue.
          </p>

          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-[10px] border border-[#F5BDBD] bg-[#FDECEC] px-3.5 py-2.5 text-sm text-[#D64545]"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              required
            />

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-sm font-medium text-[#14261F]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#12805C] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`h-11 w-full rounded-[10px] border bg-white ps-3.5 pe-11 text-sm text-[#14261F] focus:outline-none focus:ring-2 ${
                    fieldErrors.password
                      ? "border-[#D64545] focus:ring-[#D64545]/20"
                      : "border-[#D8E5DE] focus:border-[#12805C] focus:ring-[#12805C]/20"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute end-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-[#5E7068] hover:text-[#14261F]"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs font-medium text-[#D64545]">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm text-[#5E7068] cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="accent-[#12805C] h-4 w-4 rounded"
              />
              <span>Remember me</span>
            </label>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full mt-1"
            >
              Log in
            </Button>
          </form>

          <p className="text-sm text-[#5E7068] text-center mt-6">
            New here?{" "}
            <Link
              to={`/signup${safeNext !== "/" ? `?next=${encodeURIComponent(safeNext)}` : ""}`}
              className="font-semibold text-[#12805C] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
