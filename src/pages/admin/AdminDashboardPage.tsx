import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, RefreshCw, Truck } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { KarachiMap, MapMarkerItem, MapPolylineItem } from '../../components/maps/KarachiMap';
import { ReportStatusText, TripStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../lib/format';

export const AdminDashboardPage: React.FC = () => {
  const {
    reports,
    users,
    trucks,
    trips,
    areas,
    locations,
    getAreaName,
    getUserById,
    reassignNearestDriver,
  } = useApp();

  const pendingReports = reports.filter(
    (r) => r.status !== 'COMPLETED' && r.status !== 'INVALID'
  );
  const completedCleanups = reports.filter((r) => r.status === 'COMPLETED').length;
  const activeTrips = trips.filter((t) => t.status === 'STARTED');
  const collectors = users.filter((u) => u.role === 'DRIVER' && u.accountStatus === 'ACTIVE');

  const mapMarkers: MapMarkerItem[] = useMemo(() => {
    const items: MapMarkerItem[] = [];
    collectors.forEach((driver) => {
      if (!driver.currentLocation) return;
      const truck = trucks.find((t) => t.driverId === driver.uid);
      items.push({
        id: `drv-${driver.uid}`,
        lat: driver.currentLocation.lat,
        lng: driver.currentLocation.lng,
        title: `${driver.name} (${truck?.truckNumber ?? 'Collector'})`,
        subtitle: `Depot: ${driver.currentLocation.address ?? getAreaName(driver.areaId)}`,
        kind: 'truck',
      });
    });

    pendingReports.forEach((report) => {
      const citizen = getUserById(report.reportedBy);
      const assigned = getUserById(report.assignedDriverId);
      items.push({
        id: `rep-${report.id}`,
        lat: report.location.lat,
        lng: report.location.lng,
        title: `${citizen?.name ?? 'Citizen'} — ${report.title}`,
        subtitle: assigned
          ? `Assigned: ${assigned.name}${report.distanceKm ? ` (${report.distanceKm.toFixed(2)} km)` : ''}`
          : 'Awaiting collector assignment',
        kind: 'report',
      });
    });
    return items;
  }, [collectors, pendingReports, trucks]);

  const assignmentLines: MapPolylineItem[] = useMemo(() => {
    return pendingReports
      .map((report) => {
        const driver = getUserById(report.assignedDriverId);
        if (!driver?.currentLocation) return null;
        return {
          id: `link-${report.id}`,
          points: [
            [driver.currentLocation.lat, driver.currentLocation.lng] as [number, number],
            [report.location.lat, report.location.lng] as [number, number],
          ],
          color: '#0F6A43',
          weight: 2.5,
          dashed: true,
        };
      })
      .filter(Boolean) as MapPolylineItem[];
  }, [pendingReports]);

  return (
    <DashboardLayout
      section="ADMIN"
      title="Admin Dashboard"
      subtitle="Monitor where every citizen garbage pickup is requested and which nearest collector is assigned."
      headerAction={
        <Link
          to="/admin/reports"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6A43] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#0B5234]"
        >
          Manage Reports
        </Link>
      }
    >
      {/* Metrics */}
      <div className="grid grid-cols-2 divide-y divide-[#DDE4DF] rounded-xl border border-[#DDE4DF] bg-white sm:grid-cols-3 lg:grid-cols-6 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Total reports', value: reports.length },
          { label: 'Active pickups', value: pendingReports.length },
          { label: 'Collected', value: completedCleanups },
          { label: 'Collectors', value: collectors.length },
          { label: 'Active trips', value: activeTrips.length },
          { label: 'Areas / points', value: `${areas.length}/${locations.length}` },
        ].map((metric) => (
          <div key={metric.label} className="px-4 py-4">
            <div className="font-mono text-2xl font-medium text-[#122019] tabular-nums">
              {metric.value}
            </div>
            <div className="mt-0.5 text-xs text-[#4E6056]">{metric.label}</div>
          </div>
        ))}
      </div>

      {/* Live Map: Where citizens are requesting garbage pickup + nearest collector links */}
      <section className="mt-6 rounded-xl border border-[#DDE4DF] bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#122019]">
              All citizen garbage pickup locations
            </h2>
            <p className="text-xs text-[#4E6056]">
              Dashed green lines connect each citizen&apos;s garbage pin to its nearest assigned
              Garbage Collector truck.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#4E6056]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" /> Citizen request
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-[#0F6A43]" aria-hidden="true" /> Collector truck
            </span>
          </div>
        </div>
        <KarachiMap
          markers={mapMarkers}
          polylines={assignmentLines}
          fitToContent
          className="h-[360px] w-full"
        />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#DDE4DF] bg-white lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#E6ECE8] px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-[#122019]">
              Citizen pickup locations & nearest collector
            </h2>
            <Link
              to="/admin/reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6A43] hover:underline"
            >
              All reports <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6ECE8] text-xs font-semibold text-[#4E6056]">
                  <th className="px-5 py-2.5">Citizen & Location</th>
                  <th className="px-5 py-2.5">Assigned Collector</th>
                  <th className="px-5 py-2.5">Status</th>
                  <th className="px-5 py-2.5 text-right">Dispatch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6ECE8]">
                {reports.slice(0, 8).map((report) => {
                  const citizen = getUserById(report.reportedBy);
                  const driver = getUserById(report.assignedDriverId);
                  return (
                    <tr key={report.id} className="hover:bg-[#F7F9F8]">
                      <td className="px-5 py-3">
                        <Link
                          to={`/citizen/my-reports/${report.id}`}
                          className="font-semibold text-[#122019] hover:text-[#0F6A43]"
                        >
                          {citizen?.name ?? 'Citizen'}
                        </Link>
                        <div className="text-xs text-[#4E6056]">
                          {report.location.address || getAreaName(report.areaId)}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs">
                        {driver ? (
                          <div>
                            <div className="font-medium text-[#122019]">{driver.name}</div>
                            {report.distanceKm !== undefined && (
                              <div className="font-mono text-[#0F6A43] tabular-nums">
                                {report.distanceKm.toFixed(2)} km away
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#B45309]">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <ReportStatusText status={report.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        {report.status !== 'COMPLETED' && report.status !== 'INVALID' ? (
                          <button
                            type="button"
                            onClick={() => reassignNearestDriver(report.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#CBD6CF] bg-white px-2.5 py-1 text-xs font-semibold text-[#122019] hover:border-[#0F6A43] hover:text-[#0F6A43]"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            Nearest
                          </button>
                        ) : (
                          <span className="text-xs text-[#64746B]">Done</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-[#DDE4DF] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#122019]">
                Collector fleet & trips
              </h2>
              <Link
                to="/admin/trucks"
                className="text-xs font-semibold text-[#0F6A43] hover:underline"
              >
                Fleet
              </Link>
            </div>
            <div className="mt-3 divide-y divide-[#E6ECE8]">
              {trips.slice(0, 4).map((trip) => (
                <div key={trip.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#122019]">
                      {trip.truckNumber}
                    </div>
                    <div className="text-xs text-[#4E6056]">
                      {getAreaName(trip.areaId)} · {formatDateTime(trip.startedAt)}
                    </div>
                  </div>
                  <TripStatusText status={trip.status} />
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#DDE4DF] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#122019]">
              Quick management
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { label: 'Users & Collectors', to: '/admin/users' },
                { label: 'Trucks & Trips', to: '/admin/trucks' },
                { label: 'Areas & Sectors', to: '/admin/areas' },
                { label: 'Water & Shade', to: '/admin/locations' },
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="rounded-lg border border-[#DDE4DF] px-3 py-2.5 text-center text-xs font-semibold text-[#122019] hover:border-[#0F6A43] hover:text-[#0F6A43]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
};
