import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useAuth } from "../../contexts/AuthContext";
import { toFriendlyError } from "../../lib/errors";

const emailSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
});

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = emailSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(parsed.data.email);
      setSent(true);
    } catch (err) {
      setError(toFriendlyError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-6 md:p-8 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
        {sent ? (
          <div className="text-center flex flex-col items-center gap-3">
            <span className="h-12 w-12 rounded-full bg-[#E6F4EE] text-[#12805C] flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">
                mark_email_read
              </span>
            </span>
            <h1 className="text-xl font-bold text-[#14261F]">
              Check your email
            </h1>
            <p className="text-sm text-[#5E7068]">
              We have sent a reset link to your email.
            </p>
            <Link to="/login" className="mt-2">
              <Button variant="primary">Back to Log in</Button>
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-xl font-bold text-[#14261F] mb-1">
              Forgot password
            </h1>
            <p className="text-sm text-[#5E7068] mb-5">
              Enter your account email and we will send you a password reset link.
            </p>
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error || undefined}
                placeholder="name@example.com"
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="w-full"
              >
                Send reset link
              </Button>
            </form>
            <div className="text-center mt-5">
              <Link
                to="/login"
                className="text-sm font-semibold text-[#12805C] hover:underline"
              >
                Back to Log in
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
