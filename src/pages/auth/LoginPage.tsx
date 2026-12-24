import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Shield, Truck, User } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { useApp } from '../../context/AppContext';
import { roleDashboardPath } from '../../lib/format';

type AuthRole = 'CITIZEN' | 'DRIVER' | 'ADMIN';

const ROLE_META: Record<
  AuthRole,
  {
    label: string;
    heading: string;
    desc: string;
    placeholder: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  CITIZEN: {
    label: 'Citizen',
    heading: 'Citizen Sign In',
    desc: 'Report garbage with photo and map pin. The nearest collector is auto-assigned.',
    placeholder: 'you@example.com',
    Icon: User,
  },
  DRIVER: {
    label: 'Garbage Collector',
    heading: 'Garbage Collector Sign In',
    desc: 'Log in with the email and password assigned to your collector account by an Admin.',
    placeholder: 'collector@karachi.org',
    Icon: Truck,
  },
  ADMIN: {
    label: 'Admin',
    heading: 'Admin Sign In',
    desc: 'Manage Garbage Collector accounts, citizen pickup locations, trucks, and routes.',
    placeholder: 'admin@saafkarachi.org',
    Icon: Shield,
  },
};

export const LoginPage: React.FC = () => {
  const { loginWithEmail, signInWithGoogle } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const paramRole = params.get('role');
  const initialRole: AuthRole =
    paramRole === 'DRIVER' || paramRole === 'ADMIN' ? paramRole : 'CITIZEN';

  const [role, setRole] = useState<AuthRole>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState('');

  const activeMeta = ROLE_META[role];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await loginWithEmail(email, password, role);
      if (!res.ok || !res.user) {
        setError(res.error || 'Unable to sign in.');
        return;
      }
      navigate(roleDashboardPath(res.user.role));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleBusy(true);
    try {
      const res = await signInWithGoogle();
      if (!res.ok || !res.user) {
        setError(res.error || 'Google sign-in failed.');
        return;
      }
      navigate(roleDashboardPath(res.user.role));
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-[#122019]">Login</h1>
            {role === 'CITIZEN' && (
              <Link to="/register" className="text-xs font-semibold text-[#0F6A43] hover:underline">
                New citizen? Sign Up
              </Link>
            )}
          </div>

          <p className="mt-1 text-sm text-[#4E6056]">
            Select your account type to sign in separately as Citizen, Garbage Collector, or Admin.
          </p>

          <div
            role="tablist"
            aria-label="Login role selector"
            className="mt-5 grid grid-cols-3 gap-1 rounded-lg bg-[#EAEFE9] p-1"
          >
            {(['CITIZEN', 'DRIVER', 'ADMIN'] as AuthRole[]).map((option) => {
              const Icon = ROLE_META[option].Icon;
              const selected = role === option;
              return (
                <button
                  key={option}
                  role="tab"
                  aria-selected={selected}
                  type="button"
                  onClick={() => {
                    setRole(option);
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2.5 text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-white text-[#0F6A43] shadow-sm'
                      : 'text-[#4E6056] hover:text-[#122019]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {option === 'DRIVER' ? 'Collector' : ROLE_META[option].label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 rounded-lg border border-[#E6ECE8] bg-[#F7F9F8] px-4 py-3">
            <div className="text-sm font-semibold text-[#122019]">{activeMeta.heading}</div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#4E6056]">{activeMeta.desc}</p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#122019]">
                {activeMeta.label} email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={activeMeta.placeholder}
                className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] bg-white px-3.5 py-2.5 text-sm text-[#122019] placeholder:text-[#7E8F85] focus:border-[#0F6A43] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[#122019]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#0F6A43] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-[#CBD6CF] bg-white py-2.5 pr-10 pl-3.5 text-sm text-[#122019] placeholder:text-[#7E8F85] focus:border-[#0F6A43] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#4E6056] hover:text-[#122019]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#0F6A43] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B5234] disabled:opacity-60"
            >
              {busy ? 'Signing in...' : `Sign In as ${activeMeta.label}`}
            </button>
          </form>

          {role === 'ADMIN' && (
            <>
              <div className="my-4 flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-[#64746B]">
                <span className="h-px flex-1 bg-[#E6ECE8]" />
                <span>or</span>
                <span className="h-px flex-1 bg-[#E6ECE8]" />
              </div>

              <button
                type="button"
                disabled={googleBusy}
                onClick={handleGoogleSignIn}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#CBD6CF] bg-white px-4 py-2.5 text-sm font-semibold text-[#122019] transition-colors hover:border-[#0F6A43] hover:bg-[#F7FAF8] disabled:opacity-60"
              >
                {googleBusy ? 'Connecting to Google...' : 'Continue with Google'}
              </button>
            </>
          )}

          {role === 'DRIVER' && (
            <p className="mt-3 text-[11px] text-[#64746B]">
              Garbage Collector accounts are managed by Admin under{' '}
              <strong className="text-[#122019]">Admin → Manage Users</strong>.
            </p>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
