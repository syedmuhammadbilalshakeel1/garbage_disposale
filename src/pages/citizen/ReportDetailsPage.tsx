import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, User } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { KarachiMap } from '../../components/maps/KarachiMap';
import { SafeImage } from '../../components/shared/SafeImage';
import { ReportStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../lib/format';

export const ReportDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { reports, cleanups, trucks, getAreaName, getUserById } = useApp();

  const report = reports.find((r) => r.id === id);
  const cleanup = cleanups.find((c) => c.reportId === id);

  if (!report) {
    return (
      <DashboardLayout section="CITIZEN" title="Report Not Found">
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-8 text-center">
          <p className="text-sm text-[#4E6056]">We could not find a report with ID {id}.</p>
          <Link
            to="/citizen/my-reports"
            className="mt-4 inline-flex rounded-lg bg-[#0F6A43] px-4 py-2 text-xs font-semibold text-white"
          >
            Back to My Reports
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const volunteer = getUserById(report.claimedBy);
  const assignedDriver = getUserById(report.assignedDriverId);
  const assignedTruck = assignedDriver
    ? trucks.find((t) => t.driverId === assignedDriver.uid)
    : undefined;

  return (
    <DashboardLayout
      section="CITIZEN"
      title={report.title}
      subtitle={`${report.id} · ${report.category} · ${getAreaName(report.areaId)}`}
      headerAction={
        <Link
          to="/citizen/my-reports"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD6CF] bg-white px-3 py-1.5 text-xs font-semibold text-[#122019] hover:border-[#0F6A43]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back
        </Link>
      }
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-[#DDE4DF] bg-white">
            <SafeImage
              src={report.imageURL}
              alt={report.title}
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ReportStatusText status={report.status} />
                <span className="text-xs text-[#4E6056]">
                  Submitted {formatDateTime(report.createdAt)}
                </span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#3C4D43]">{report.description}</p>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#E6ECE8] pt-4 text-xs text-[#4E6056]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#0F6A43]" aria-hidden="true" />
                  {report.location.address || getAreaName(report.areaId)}
                </span>
                {assignedDriver && (
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-[#0F6A43]" aria-hidden="true" />
                    Nearest collector:{' '}
                    <strong className="text-[#122019]">
                      {assignedDriver.name}
                      {assignedTruck ? ` (${assignedTruck.truckNumber})` : ''}
                    </strong>
                    {report.distanceKm !== undefined ? ` · ${report.distanceKm.toFixed(2)} km` : ''}
                  </span>
                )}
                {volunteer && (
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                    Assigned helper: <strong className="text-[#122019]">{volunteer.name}</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {cleanup && (
            <section className="rounded-xl border border-[#DDE4DF] bg-white p-6">
              <h2 className="font-display text-lg font-semibold text-[#122019]">
                Cleanup completion evidence
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 text-xs font-medium text-[#4E6056]">Before cleanup</div>
                  <SafeImage
                    src={cleanup.beforeImageURL}
                    alt="Before cleanup"
                    className="aspect-[4/3] w-full rounded-lg border border-[#DDE4DF] object-cover"
                  />
                </div>
                <div>
                  <div className="mb-1.5 text-xs font-medium text-[#0F6A43]">After cleanup</div>
                  <SafeImage
                    src={cleanup.afterImageURL}
                    alt="After cleanup"
                    className="aspect-[4/3] w-full rounded-lg border border-[#DDE4DF] object-cover"
                  />
                </div>
              </div>
              <p className="mt-4 text-sm text-[#3C4D43]">{cleanup.completionNote}</p>
              <p className="mt-1 text-xs text-[#64746B]">
                Completed on {formatDateTime(cleanup.completedAt)}
              </p>
            </section>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-[#DDE4DF] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#122019]">Location pin</h2>
            <KarachiMap
              center={[report.location.lat, report.location.lng]}
              zoom={14}
              markers={[
                {
                  id: report.id,
                  lat: report.location.lat,
                  lng: report.location.lng,
                  title: report.title,
                  subtitle: report.location.address,
                  kind: 'report',
                },
              ]}
              className="mt-3 h-[240px] w-full"
            />
            <div className="mt-2 font-mono text-xs text-[#4E6056] tabular-nums">
              {report.location.lat.toFixed(5)}, {report.location.lng.toFixed(5)}
            </div>
          </section>

          <section className="rounded-xl border border-[#DDE4DF] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#122019]">Status timeline</h2>
            <ol className="mt-4 space-y-4">
              {report.timeline.map((event, idx) => (
                <li key={`${event.timestamp}-${idx}`} className="border-b border-[#E6ECE8] pb-3 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#122019]">{event.label}</span>
                    <span className="text-xs text-[#64746B]">
                      {formatDateTime(event.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#4E6056]">{event.note}</p>
                  <p className="mt-0.5 text-xs text-[#64746B]">By {event.actorName}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
};
