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
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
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
