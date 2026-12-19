import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft } from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import FormInput from "../../components/FormInput";
import { validateEmail } from "../../utils/validators";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const message = validateEmail(email);
    setError(message);
    if (message) return;
    // Demo only: password reset by email is not enabled in this version.
    setSubmitted(true);
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we'll help you reset it."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-brand-royal hover:underline">
          <ArrowLeft size={16} /> Back to login
        </Link>
      }
    >
      {submitted ? (
        <div className="text-center">
          <h2 className="text-lg font-bold text-brand-navy">Request recorded (demo)</h2>
          <p className="mt-2 text-sm text-slate-600">
            Password reset emails are not enabled in this version, so nothing was sent to{" "}
            <span className="font-medium">{email}</span>. Please ask an administrator to reset your password.
          </p>
          <button
            onClick={() => setSubmitted(false)}
            className="mt-5 text-sm font-semibold text-brand-royal hover:underline"
          >
            Try a different email
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormInput
            label="Email"
            id="email"
            name="email"
            type="email"
            icon={Mail}
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            error={error}
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-brand-royal px-6 py-3 font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
          >
            Send reset link
          </button>
        </form>
      )}
    </AuthLayout>
  );
}