import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { useApp } from '../../context/AppContext';

export const ForgotPasswordPage: React.FC = () => {
  const { sendPasswordReset } = useApp();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError('');
    setBusy(true);
    try {
      const res = await sendPasswordReset(email);
      if (!res.ok) {
        setError(res.error || 'Could not send reset email.');
        return;
      }
      setSubmitted(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-[#122019]">Reset your password</h1>
          <p className="mt-1.5 text-sm text-[#4E6056]">
            Enter your registered email address and Firebase will send password reset instructions.
          </p>

          {submitted ? (
            <div className="mt-6 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-4">
              <div className="flex items-start gap-2.5 text-sm text-[#166534]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Reset email sent</p>
                  <p className="mt-1 text-xs leading-relaxed">
                    If an account exists for <span className="font-medium">{email}</span>, a reset
                    link has been sent to your inbox.
                  </p>
                </div>
              </div>
              <Link
                to="/login"
                className="mt-4 inline-flex text-xs font-semibold text-[#0F6A43] hover:underline"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
                >
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="reset-email" className="block text-sm font-medium text-[#122019]">
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#0F6A43] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B5234] disabled:opacity-60"
              >
                {busy ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-[#4E6056]">
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-[#0F6A43] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </section>
    </PublicLayout>
  );
};
