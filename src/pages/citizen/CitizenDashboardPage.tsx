import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, FilePlus2, ThermometerSun, Truck } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { KarachiMap, MapMarkerItem } from '../../components/maps/KarachiMap';
import { SafeImage } from '../../components/shared/SafeImage';
import { ReportStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { formatRelativeTime } from '../../lib/format';

export const CitizenDashboardPage: React.FC = () => {
  const { currentUser, reports, notifications, heatInfo, locations, getAreaName } = useApp();

  const myUser = currentUser?.role === 'CITIZEN' ? currentUser : null;
  const ownReports = myUser ? reports.filter((r) => r.reportedBy === myUser.uid) : reports.slice(0, 4);
  const myAlerts = myUser
    ? notifications.filter((n) => n.userId === myUser.uid)
    : notifications.slice(0, 3);
  const latestAlert = myAlerts[0];

  const counts = {
    pending: ownReports.filter((r) => r.status === 'PENDING').length,
    active: ownReports.filter((r) => r.status === 'CLAIMED' || r.status === 'IN_PROGRESS').length,
    completed: ownReports.filter((r) => r.status === 'COMPLETED').length,
    total: ownReports.length,
  };

  const mapMarkers: MapMarkerItem[] = [
    ...ownReports.map((r) => ({
      id: r.id,
      lat: r.location.lat,
      lng: r.location.lng,
      title: r.title,
      subtitle: `${r.category} · ${getAreaName(r.areaId)}`,
      kind: 'report' as const,
    })),
    ...locations
      .filter((l) => l.active)
      .slice(0, 4)
      .map((l) => ({
        id: l.id,
        lat: l.location.lat,
        lng: l.location.lng,
        title: l.name,
        subtitle: l.type === 'WATER' ? 'Drinking Water Point' : 'Shade Shelter',
        kind: l.type === 'WATER' ? ('water' as const) : ('shade' as const),
      })),
  ];

  return (
    <DashboardLayout
      section="CITIZEN"
      title={currentUser ? `Welcome, ${currentUser.name.split(' ')[0]}` : 'Citizen Dashboard'}
      subtitle={
        currentUser
          ? `Area for truck alerts: ${getAreaName(currentUser.areaId)}`
          : 'Track your garbage reports, neighborhood truck alerts, and heat-safety stations.'
      }
      headerAction={
        <Link
          to="/citizen/report"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6A43] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#0B5234]"
        >
          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
          Report Garbage
        </Link>
      }
    >
      {/* Status metrics strip */}
      <div className="grid grid-cols-2 divide-y divide-[#DDE4DF] rounded-xl border border-[#DDE4DF] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Total submitted', value: counts.total },
          { label: 'Pending pickup', value: counts.pending },
          { label: 'In progress', value: counts.active },
          { label: 'Completed cleanups', value: counts.completed },
        ].map((stat) => (
          <div key={stat.label} className="px-5 py-4">
            <div className="font-mono text-2xl font-medium text-[#122019] tabular-nums">
              {stat.value}
            </div>
            <div className="mt-0.5 text-xs text-[#4E6056]">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Latest Truck Alert Banner */}
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[#DDE4DF] bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF3EE] text-[#0F6A43]">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#4E6056]">
              <span>Latest truck alert</span>
              {latestAlert && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(latestAlert.createdAt)}</span>
                </>
              )}
            </div>
            <p className="mt-1 text-sm font-semibold text-[#122019]">
              {latestAlert
                ? latestAlert.message
                : 'No garbage truck alerts for your area yet. You will be alerted when a driver starts a trip.'}
            </p>
          </div>
        </div>
        <Link
          to="/citizen/notifications"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#0F6A43] hover:underline"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          All alerts
        </Link>
      </div>

      {/* Main Split: Recent Reports & Map + Heat Summary */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#DDE4DF] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E6ECE8] px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-[#122019]">Recent reports</h2>
            <Link
              to="/citizen/my-reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6A43] hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {ownReports.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[#4E6056]">You have not submitted any garbage reports yet.</p>
              <Link
                to="/citizen/report"
                className="mt-3 inline-flex rounded-lg bg-[#0F6A43] px-4 py-2 text-xs font-semibold text-white"
              >
                Submit first report
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E6ECE8]">
              {ownReports.slice(0, 4).map((report) => (
                <Link
                  key={report.id}
                  to={`/citizen/my-reports/${report.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[#F7F9F8]"
                >
                  <SafeImage
                    src={report.imageURL}
                    alt={report.title}
                    className="h-14 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[#122019]">
                      {report.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#4E6056]">
                      <span>{report.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getAreaName(report.areaId)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(report.createdAt)}</span>
                    </div>
                  </div>
                  <ReportStatusText status={report.status} />
                </Link>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-[#DDE4DF] bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#122019]">
                <ThermometerSun className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                Heat & Safety Summary
              </div>
              <Link
                to="/citizen/heat-safety"
                className="text-xs font-semibold text-[#0F6A43] hover:underline"
              >
                Details
              </Link>
            </div>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-mono text-3xl font-medium text-[#122019] tabular-nums">
                {heatInfo.temperatureC}°C
              </span>
              <span className="text-xs text-[#4E6056]">
                Feels like {heatInfo.feelsLikeC}°C · {heatInfo.advisoryLevel}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#4E6056]">
              Humidity {heatInfo.humidityPct}% · UV Index {heatInfo.uvIndex} · {locations.length}{' '}
              mapped water & shade spots.
            </p>
          </section>

          <section className="rounded-xl border border-[#DDE4DF] bg-white p-4">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="font-display text-sm font-semibold text-[#122019]">
                Nearby reports & relief points
              </h2>
              <span className="text-xs text-[#4E6056]">Karachi</span>
            </div>
            <KarachiMap markers={mapMarkers} className="h-[220px] w-full" zoom={11} />
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
};
