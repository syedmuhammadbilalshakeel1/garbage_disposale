import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    const go = () => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (pathname !== '/') {
      navigate('/');
      window.setTimeout(go, 80);
    } else {
      go();
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9F8] text-[#122019]">
      <header className="sticky top-0 z-40 border-b border-[#DDE4DF] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-[#0F6A43] whitespace-nowrap shrink-0"
          >
            Saaf Karachi
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
            <Link
              to="/"
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                pathname === '/'
                  ? 'text-[#0F6A43] underline decoration-[#0F6A43] decoration-2 underline-offset-8'
                  : 'text-[#4E6056] hover:text-[#122019]'
              }`}
            >
              Home
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="text-sm font-medium whitespace-nowrap shrink-0 text-[#4E6056] transition-colors hover:text-[#122019]"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('areas')}
              className="text-sm font-medium whitespace-nowrap shrink-0 text-[#4E6056] transition-colors hover:text-[#122019]"
            >
              Coverage Areas
            </button>
            <Link
              to="/about"
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                pathname === '/about'
                  ? 'text-[#0F6A43] underline decoration-[#0F6A43] decoration-2 underline-offset-8'
                  : 'text-[#4E6056] hover:text-[#122019]'
              }`}
            >
              About
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/login"
              className="hidden rounded-lg bg-[#0F6A43] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0B5234] sm:inline-flex"
            >
              Login / Sign Up
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDE4DF] text-[#122019] md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#DDE4DF] bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-1">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#122019] hover:bg-[#F1F5F2]"
              >
                Home
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#122019] hover:bg-[#F1F5F2]"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('areas')}
                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#122019] hover:bg-[#F1F5F2]"
              >
                Coverage Areas
              </button>
              <Link
                to="/about"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#122019] hover:bg-[#F1F5F2]"
              >
                About
              </Link>
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex items-center justify-center rounded-lg bg-[#0F6A43] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Login / Sign Up
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#DDE4DF] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="font-display text-lg font-bold text-[#0F6A43]">Saaf Karachi</div>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#4E6056]">
                A community sanitation platform connecting residents, Admin-assigned garbage
                collectors, and supervisors for cleaner neighborhoods across Karachi.
              </p>
            </div>
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#122019]">Navigation</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#4E6056]">
                <li>
                  <Link to="/" className="hover:text-[#0F6A43]">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#0F6A43]">
                    About Project
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#0F6A43]">
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#0F6A43]">
                    Citizen Sign Up
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#122019]">Account Access</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#4E6056]">
                <li>
                  <Link to="/login?role=CITIZEN" className="hover:text-[#0F6A43]">
                    Citizen Login
                  </Link>
                </li>
                <li>
                  <Link to="/login?role=DRIVER" className="hover:text-[#0F6A43]">
                    Collector Login
                  </Link>
                </li>
                <li>
                  <Link to="/login?role=ADMIN" className="hover:text-[#0F6A43]">
                    Admin Login
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[#E6ECE8] pt-6 text-xs text-[#4E6056] sm:flex-row">
            <span>© 2026 Saaf Karachi Civic Initiative. All rights reserved.</span>
            <span>Karachi, Sindh, Pakistan</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
