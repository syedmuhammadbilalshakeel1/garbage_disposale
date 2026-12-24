import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, User } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { useApp } from '../../context/AppContext';
import { KARACHI_AREA_PRESETS } from '../../data/constants';
import { roleDashboardPath } from '../../lib/format';

export const RegisterPage: React.FC = () => {
  const { areas, registerWithEmail } = useApp();
  const navigate = useNavigate();

  const areaOptions = areas.filter((a) => a.active).length > 0
    ? areas.filter((a) => a.active)
    : KARACHI_AREA_PRESETS;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [areaId, setAreaId] = useState(areaOptions[0]?.id || 'area-gulshan');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await registerWithEmail({
        name,
        email,
        password,
        phone,
        areaId: areaId || areaOptions[0]?.id || 'area-gulshan',
      });
      if (!res.ok) {
        setError(res.error || 'Registration failed.');
        return;
      }
      if (res.needsVerification) {
        setNeedsVerification(true);
        return;
      }
      if (res.user) {
        navigate(roleDashboardPath(res.user.role));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-[#122019]">Citizen Sign Up</h1>
            <Link to="/login" className="text-xs font-semibold text-[#0F6A43] hover:underline">
              Already registered? Login
            </Link>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#E6ECE8] bg-[#F7F9F8] px-3.5 py-3 text-xs leading-relaxed text-[#4E6056]">
            <User className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6A43]" aria-hidden="true" />
            <span>
              Only <strong className="text-[#122019]">Citizen</strong> accounts can be created here.
              Garbage Collector roles are assigned exclusively by an Admin.
            </span>
          </div>

          {needsVerification ? (
            <div className="mt-5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm text-[#166534]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-semibold">Verification email sent</div>
                  <p className="mt-1 text-xs leading-relaxed">
                    Please check <strong className="font-mono">{email}</strong> and click the
                    verification link before signing in. Your name, phone, and area will be saved
                    automatically to your profile once verified.
                  </p>
                  <Link
                    to="/login"
                    className="mt-3 inline-flex text-xs font-semibold text-[#0F6A43] hover:underline"
                  >
                    Go to Login
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-name" className="block text-sm font-medium text-[#122019]">
                      Full name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter full name"
                      className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-phone" className="block text-sm font-medium text-[#122019]">
                      Phone number
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 300 1234567"
                      className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-[#122019]">
                    Email address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="reg-area" className="block text-sm font-medium text-[#122019]">
                    Your Karachi area (used for collector truck alerts)
                  </label>
                  <select
                    id="reg-area"
                    value={areaId}
                    onChange={(e) => setAreaId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] bg-white px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
                  >
                    {areaOptions.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name} ({area.district})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-pass" className="block text-sm font-medium text-[#122019]">
                      Password
                    </label>
                    <input
                      id="reg-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-confirm"
                      className="block text-sm font-medium text-[#122019]"
                    >
                      Confirm password
                    </label>
                    <input
                      id="reg-confirm"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-lg bg-[#0F6A43] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B5234] disabled:opacity-60"
                >
                  {busy ? 'Creating account...' : 'Create Citizen Account'}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
