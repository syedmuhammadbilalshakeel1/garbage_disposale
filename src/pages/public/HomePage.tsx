import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Camera, CheckCircle2, MapPin, Truck } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { SafeImage } from '../../components/shared/SafeImage';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../data/constants';

export const HomePage: React.FC = () => {
  const { reports, users, areas, trucks, trips } = useApp();
  const completedCount = reports.filter((r) => r.status === 'COMPLETED').length;
  const activeCollectors = users.filter((u) => u.role === 'DRIVER' && u.accountStatus === 'ACTIVE');

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-[#0F6A43]">Karachi Civic Sanitation Platform</p>
            <h1 className="mt-3 max-w-xl font-display text-4xl font-bold tracking-tight text-balance text-[#122019] sm:text-5xl">
              Cleaner streets, smarter collector routes, instant alerts.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-[#4E6056]">
              Citizens report roadside garbage with a photo and map pin. The nearest Garbage
              Collector receives the report directly, follows an optimized map route, and alerts
              residents before arriving.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F6A43] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0B5234]"
              >
                Login / Sign Up
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg border border-[#C6D2CA] bg-white px-5 py-3 text-sm font-semibold text-[#122019] transition-colors hover:border-[#0F6A43] hover:text-[#0F6A43]"
              >
                Citizen Sign Up
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] overflow-hidden rounded-xl border border-[#DDE4DF] bg-[#E8EFEA] lg:min-h-[400px]">
              <SafeImage
                src={IMAGES.heroCivic}
                alt="Sunlit cleaned boulevard in Karachi lined with sandstone architecture and neem trees"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column impact metrics row */}
        <div className="mt-10 grid grid-cols-2 divide-y divide-[#DDE4DF] border-y border-[#DDE4DF] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            { label: 'Citizen reports logged', value: reports.length, unit: 'total' },
            { label: 'Pickups completed', value: completedCount, unit: 'cleared' },
            { label: 'Active collector trucks', value: trucks.filter((t) => t.active).length, unit: 'fleet' },
            { label: 'Neighborhood sectors', value: areas.length, unit: 'covered' },
          ].map((metric) => (
            <div key={metric.label} className="px-6 py-5">
              <div className="font-mono text-2xl font-medium text-[#122019] tabular-nums sm:text-3xl">
                {metric.value}
              </div>
              <div className="mt-1 text-xs font-medium text-[#4E6056]">
                {metric.label} · {metric.unit}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-[#DDE4DF] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-balance text-[#122019]">
              How Saaf Karachi dispatches every pickup
            </h2>
            <p className="mt-2 text-base text-[#4E6056]">
              Connected workflows link Citizens, Admin-assigned Garbage Collectors, and Supervisors.
            </p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              {
                num: '01.',
                title: 'Citizen submits a pinned report',
                desc: 'Upload a photo, select a waste category, and place a pin on the Karachi street map.',
                Icon: Camera,
                linkLabel: 'Citizen Sign Up',
                to: '/register',
              },
              {
                num: '02.',
                title: 'Nearest collector receives it directly',
                desc: 'Distance is calculated automatically so the closest active Garbage Collector gets the stop on their route.',
                Icon: Truck,
                linkLabel: 'Collector Sign In',
                to: '/login?role=DRIVER',
              },
              {
                num: '03.',
                title: 'Instant area arrival alert',
                desc: 'When the collector departs for a new location or stop, citizens registered in that area are alerted right away.',
                Icon: CheckCircle2,
                linkLabel: 'Admin Sign In',
                to: '/login?role=ADMIN',
              },
            ].map((step) => (
              <div key={step.num} className="flex flex-col border-t border-[#DDE4DF] pt-5">
                <div className="flex items-center justify-between text-sm font-semibold text-[#0F6A43]">
                  <span className="font-mono tabular-nums">{step.num}</span>
                  <step.Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-[#122019]">
                  {step.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4E6056]">{step.desc}</p>
                <Link
                  to={step.to}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6A43] hover:underline"
                >
                  {step.linkLabel}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Coverage Areas & Dedicated Login Section (replaces Heat Safety on Home) */}
      <section id="areas" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl border border-[#DDE4DF] bg-white p-6 lg:col-span-7">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#0F6A43]">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>Active Karachi Coverage</span>
                <span className="text-[#9AA9A0]">·</span>
                <span>{areas.filter((a) => a.active).length} neighborhoods live</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#122019]">
                Neighborhoods served by daily collection routes
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4E6056]">
                Each neighborhood is mapped to its nearest depot truck so reports reach the closest
                collector and route schedules stay transparent from depot to transfer site.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {areas
                  .filter((a) => a.active)
                  .slice(0, 6)
                  .map((area) => (
                    <div
                      key={area.id}
                      className="flex items-center justify-between border-b border-[#E6ECE8] py-2.5"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#122019]">{area.name}</div>
                        <div className="text-xs text-[#4E6056]">{area.district}</div>
                      </div>
                      <span className="font-mono text-xs text-[#0F6A43] tabular-nums">Active</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#E6ECE8] pt-4 text-xs text-[#4E6056]">
              <span>
                {activeCollectors.length} active collectors · {trips.length} recent trips logged
              </span>
              <Link to="/register" className="font-semibold text-[#0F6A43] hover:underline">
                Register your area
              </Link>
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-xl border border-[#DDE4DF] bg-white lg:col-span-5">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#E8EFEA]">
              <SafeImage
                src={IMAGES.volunteers}
                alt="Community sanitation team coordinating street waste collection in Karachi"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#0F6A43]">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  <span>Separate Role Access</span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-[#122019]">
                  Sign in to your account
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4E6056]">
                  Citizens can sign up anytime. Garbage Collector accounts are issued by Admin so
                  only verified trucks receive pickup routes.
                </p>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                <Link
                  to="/login?role=CITIZEN"
                  className="rounded-lg border border-[#DDE4DF] px-2.5 py-2 text-center text-xs font-semibold text-[#122019] hover:border-[#0F6A43] hover:text-[#0F6A43]"
                >
                  Citizen
                </Link>
                <Link
                  to="/login?role=DRIVER"
                  className="rounded-lg border border-[#DDE4DF] px-2.5 py-2 text-center text-xs font-semibold text-[#122019] hover:border-[#0F6A43] hover:text-[#0F6A43]"
                >
                  Collector
                </Link>
                <Link
                  to="/login?role=ADMIN"
                  className="rounded-lg border border-[#DDE4DF] px-2.5 py-2 text-center text-xs font-semibold text-[#122019] hover:border-[#0F6A43] hover:text-[#0F6A43]"
                >
                  Admin
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
