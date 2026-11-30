import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Logo } from "../../components/ui/Logo";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { signUpSchema } from "../../lib/validators";

export default function SignUpPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signUp } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rawNext = searchParams.get("next") || "/";
  const safeNext = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  const passwordStrength =
    password.length === 0
      ? null
      : password.length < 6
      ? { label: "Too short (minimum 6 characters)", color: "text-[#D64545]" }
      : password.length < 10
      ? { label: "Good password length", color: "text-[#E0A100]" }
      : { label: "Strong password", color: "text-[#12805C]" };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = signUpSchema.safeParse({
      full_name: fullName,
      phone,
      email,
      password,
      confirmPassword,
      agreeTerms,
    });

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
      await signUp({
        full_name: parsed.data.full_name,
        phone: parsed.data.phone,
        email: parsed.data.email,
        password: parsed.data.password,
      });
      showToast("Account created! Welcome to Zafar Medical Store.", "success");
      navigate(safeNext, { replace: true });
    } catch (err) {
      setFormError(toFriendlyError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] overflow-hidden shadow-[0_2px_8px_rgba(20,38,31,0.06)] grid grid-cols-1 md:grid-cols-2">
        <div className="bg-[#E6F4EE] p-6 md:p-10 flex flex-col justify-between gap-6">
          <div>
            <Logo />
            <h1 className="text-2xl font-bold text-[#14261F] mt-6">
              Create your account
            </h1>
            <p className="text-sm text-[#5E7068] mt-2 leading-relaxed">
              Save delivery addresses, reorder medicines quickly, and check
              prescription updates anytime.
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

        <div className="p-6 md:p-10">
          <h2 className="text-xl font-bold text-[#14261F] mb-1">Sign up</h2>
          <p className="text-sm text-[#5E7068] mb-5">
            Fill in your details to get started.
          </p>

          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-[10px] border border-[#F5BDBD] bg-[#FDECEC] px-3.5 py-2.5 text-sm text-[#D64545]"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
            <Input
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={fieldErrors.full_name}
              placeholder="Ali Khan"
              required
            />
            <Input
              label="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={fieldErrors.phone}
              placeholder="03001234567"
              required
            />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              placeholder="name@example.com"
              required
            />

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="signup-password"
                className="text-sm font-medium text-[#14261F]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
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
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute end-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-[8px] flex items-center justify-center text-[#5E7068]"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="text-xs font-medium text-[#D64545]">
                  {fieldErrors.password}
                </p>
              ) : (
                passwordStrength && (
                  <p className={`text-xs font-medium ${passwordStrength.color}`}>
                    {passwordStrength.label}
                  </p>
                )
              )}
            </div>

            <Input
              label="Confirm password"
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors.confirmPassword}
              required
            />

            <div className="flex flex-col gap-1">
              <label className="flex items-start gap-2.5 text-xs text-[#5E7068] cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="accent-[#12805C] h-4 w-4 mt-0.5 rounded"
                />
                <span>
                  I agree to the{" "}
                  <Link to="/terms" className="text-[#12805C] underline">
                    Terms & Conditions
                  </Link>{" "}
                  and{" "}
                  <Link to="/privacy" className="text-[#12805C] underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {fieldErrors.agreeTerms && (
                <p className="text-xs font-medium text-[#D64545]">
                  {fieldErrors.agreeTerms}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full mt-1"
            >
              Create account
            </Button>
          </form>

          <p className="text-sm text-[#5E7068] text-center mt-5">
            Already have an account?{" "}
            <Link
              to={`/login${safeNext !== "/" ? `?next=${encodeURIComponent(safeNext)}` : ""}`}
              className="font-semibold text-[#12805C] hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
