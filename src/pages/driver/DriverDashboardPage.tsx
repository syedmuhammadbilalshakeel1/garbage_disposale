import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Flag,
  MapPin,
  Navigation,
  Route,
  Truck,
  XCircle,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { KarachiMap, MapMarkerItem, MapPolylineItem } from '../../components/maps/KarachiMap';
import { SafeImage } from '../../components/shared/SafeImage';
import { TripStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { DISPOSAL_SITES, ROUTE_CHECKPOINTS } from '../../data/constants';
import { formatDateTime, formatRelativeTime } from '../../lib/format';
import { distanceKm } from '../../lib/geo';
import { GarbageReport } from '../../types';

interface JourneyStop {
  id: string;
  order: number;
  kind: 'REPORT' | 'CHECKPOINT';
  title: string;
  address: string;
  areaId: string;
  lat: number;
  lng: number;
  legKm: number;
  cumulativeKm: number;
  report?: GarbageReport;
}

export const DriverDashboardPage: React.FC = () => {
  const {
    currentUser,
    users,
    areas,
    trucks,
    trips,
    reports,
    notifications,
    getAreaName,
    getUserById,
    departToStop,
    completeTrip,
    cancelTrip,
    collectorClaimReport,
    collectorMarkCollected,
    markNotificationRead,
  } = useApp();

  const allDrivers = users.filter((u) => u.role === 'DRIVER' && u.accountStatus === 'ACTIVE');
  const [previewDriverId, setPreviewDriverId] = useState(allDrivers[0]?.uid || '');

  const driver =
    currentUser?.role === 'DRIVER'
      ? currentUser
      : allDrivers.find((d) => d.uid === previewDriverId) ?? allDrivers[0];

  const assignedTruck = driver
    ? trucks.find((t) => t.driverId === driver.uid && t.active)
    : undefined;

  const activeTrip = assignedTruck?.activeTripId
    ? trips.find((t) => t.id === assignedTruck.activeTripId)
    : undefined;

  const activeAreas = areas.filter((a) => a.active);
  const [nextAreaId, setNextAreaId] = useState(driver?.areaId || activeAreas[0]?.id || '');

  // Direct citizen report alerts delivered straight to this nearest collector
  const incomingAlerts = useMemo(() => {
    if (!driver) return [];
    return notifications
      .filter((n) => n.userId === driver.uid && n.type === 'REPORT_ASSIGNED')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [notifications, driver]);

  const unreadIncoming = incomingAlerts.filter((n) => !n.read);

  // Unclaimed pending citizen dump reports waiting for a collector to claim
  const pendingToClaimReports = useMemo(() => {
    return reports.filter((r) => r.status === 'PENDING');
  }, [reports]);

  // Claimed pickups assigned to this collector's route
  const myPendingReports = useMemo(() => {
    if (!driver) return [];
    return reports.filter(
      (r) =>
        r.assignedDriverId === driver.uid &&
        r.status !== 'PENDING' &&
        r.status !== 'COMPLETED' &&
        r.status !== 'INVALID'
    );
  }, [reports, driver]);

  const myCompletedCount = useMemo(() => {
    if (!driver) return 0;
    return reports.filter((r) => r.assignedDriverId === driver.uid && r.status === 'COMPLETED')
      .length;
  }, [reports, driver]);

  const startCoords = driver?.currentLocation ?? {
    lat: areas.find((a) => a.id === driver?.areaId)?.center.lat ?? 24.8607,
    lng: areas.find((a) => a.id === driver?.areaId)?.center.lng ?? 67.0511,
    address: `${getAreaName(driver?.areaId || '')} Depot`,
  };

  // Build full journey: Start Depot -> Nearest ordered (Citizen Reports + Scheduled Checkpoints) -> End Disposal Site
  const fullJourney = useMemo(() => {
    const rawStops: Omit<JourneyStop, 'order' | 'legKm' | 'cumulativeKm'>[] = [
      ...myPendingReports.map((r) => ({
        id: `rep-${r.id}`,
        kind: 'REPORT' as const,
        title: r.title,
        address: r.location.address || getAreaName(r.areaId),
        areaId: r.areaId,
        lat: r.location.lat,
        lng: r.location.lng,
        report: r,
      })),
      ...(driver
        ? ROUTE_CHECKPOINTS.filter((cp) => cp.areaId === driver.areaId)
        : []
      ).map((cp, idx) => ({
        id: `cp-${cp.id}-${idx}`,
        kind: 'CHECKPOINT' as const,
        title: cp.title,
        address: cp.address,
        areaId: cp.areaId,
        lat: cp.lat,
        lng: cp.lng,
      })),
    ];

    const remaining = [...rawStops];
    const ordered: JourneyStop[] = [];
    const path: [number, number][] = [[startCoords.lat, startCoords.lng]];
    let current = { lat: startCoords.lat, lng: startCoords.lng };
    let totalKm = 0;

    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = distanceKm(current, remaining[0]);
      for (let i = 1; i < remaining.length; i += 1) {
        const d = distanceKm(current, remaining[i]);
        if (d < bestDist) {
          bestIdx = i;
          bestDist = d;
        }
      }
      const [next] = remaining.splice(bestIdx, 1);
      totalKm = Number((totalKm + bestDist).toFixed(2));
      ordered.push({
        ...next,
        order: ordered.length + 1,
        legKm: bestDist,
        cumulativeKm: totalKm,
      });
      path.push([next.lat, next.lng]);
      current = { lat: next.lat, lng: next.lng };
    }

    // Pick nearest final disposal / transfer station at end of journey
    const disposalSite =
      distanceKm(current, DISPOSAL_SITES[0]) <= distanceKm(current, DISPOSAL_SITES[1])
        ? DISPOSAL_SITES[0]
        : DISPOSAL_SITES[1];
    const finalLegKm = distanceKm(current, disposalSite);
    totalKm = Number((totalKm + finalLegKm).toFixed(2));
    path.push([disposalSite.lat, disposalSite.lng]);

    return { stops: ordered, disposalSite, finalLegKm, totalKm, path };
  }, [myPendingReports, driver, startCoords.lat, startCoords.lng]);

  const mapMarkers: MapMarkerItem[] = useMemo(() => {
    const items: MapMarkerItem[] = [];
    if (driver) {
      items.push({
        id: `depot-${driver.uid}`,
        lat: startCoords.lat,
        lng: startCoords.lng,
        title: `START: ${startCoords.address ?? 'Collector Depot'}`,
        subtitle: `${driver.name} (${assignedTruck?.truckNumber ?? 'Collector'})`,
        kind: 'truck',
      });
    }

    fullJourney.stops.forEach((stop) => {
      items.push({
        id: stop.id,
        lat: stop.lat,
        lng: stop.lng,
        title: `Stop #${stop.order}: ${stop.title}`,
        subtitle: `${stop.kind === 'REPORT' ? 'Citizen Report' : 'Area Checkpoint'} · ${stop.address} (+${stop.legKm.toFixed(2)} km)`,
        kind: stop.kind === 'REPORT' ? 'stop' : 'checkpoint',
        label: stop.order,
      });
    });

    items.push({
      id: fullJourney.disposalSite.id,
      lat: fullJourney.disposalSite.lat,
      lng: fullJourney.disposalSite.lng,
      title: `END: ${fullJourney.disposalSite.name}`,
      subtitle: `${fullJourney.disposalSite.address} (+${fullJourney.finalLegKm.toFixed(2)} km)`,
      kind: 'end',
    });

    return items;
  }, [driver, startCoords.lat, startCoords.lng, assignedTruck, fullJourney]);

  const polylines: MapPolylineItem[] = useMemo(
    () =>
      fullJourney.path.length >= 2
        ? [
            {
              id: 'collector-full-route',
              points: fullJourney.path,
              color: '#0F6A43',
              weight: 4,
            },
          ]
        : [],
    [fullJourney.path]
  );

  const selectedAreaCitizens = users.filter(
    (u) => u.role === 'CITIZEN' && u.accountStatus === 'ACTIVE' && u.areaId === nextAreaId
  ).length;

  const driverTrips = driver ? trips.filter((t) => t.driverId === driver.uid) : trips;

  const handleDepartToStop = (stop: JourneyStop) => {
    if (!driver) return;
    departToStop({
      driverId: driver.uid,
      areaId: stop.areaId,
      stopTitle: stop.title,
      lat: stop.lat,
      lng: stop.lng,
    });
  };

  const handleDepartToArea = () => {
    if (!driver) return;
    departToStop({
      driverId: driver.uid,
      areaId: nextAreaId,
      stopTitle: `Scheduled Pickup (${getAreaName(nextAreaId)})`,
    });
  };

  return (
    <DashboardLayout
      section="DRIVER"
      title="Collector Route & Journey"
      subtitle="See your complete path from start depot through citizen reports and checkpoints to the final transfer site."
      headerAction={
        allDrivers.length > 1 ? (
          <select
            aria-label="Select garbage collector truck"
            value={driver?.uid || ''}
            onChange={(e) => setPreviewDriverId(e.target.value)}
            className="rounded-lg border border-[#CBD6CF] bg-white px-3 py-1.5 text-xs font-medium text-[#122019]"
          >
            {allDrivers.map((d) => (
              <option key={d.uid} value={d.uid}>
                {d.name}
              </option>
            ))}
          </select>
        ) : undefined
      }
    >
      {/* Direct incoming citizen report alerts */}
      {unreadIncoming.length > 0 && (
        <section className="mb-6 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
              <Bell className="h-4 w-4" aria-hidden="true" />
              Direct report alert ({unreadIncoming.length} new nearest pickup
              {unreadIncoming.length === 1 ? '' : 's'})
            </h2>
          </div>
          <div className="mt-2.5 divide-y divide-[#FDE68A]/70">
            {unreadIncoming.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className="flex flex-col justify-between gap-2 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div className="text-xs text-[#78350F]">
                  <span className="font-semibold">{alert.message}</span>{' '}
                  <span className="text-[#92400E]">· {formatRelativeTime(alert.createdAt)}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {alert.areaId && driver && (
                    <button
                      type="button"
                      onClick={() => {
                        departToStop({
                          driverId: driver.uid,
                          areaId: alert.areaId!,
                          stopTitle: 'Citizen Reported Waste Pickup',
                        });
                        markNotificationRead(alert.id);
                      }}
                      className="rounded-md bg-[#0F6A43] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0B5234]"
                    >
                      Depart & Alert Area
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => markNotificationRead(alert.id)}
                    className="rounded-md border border-[#F59E0B]/40 bg-white px-2.5 py-1 text-xs font-medium text-[#92400E]"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Metrics Strip */}
      <div className="mb-6 grid grid-cols-2 divide-y divide-[#DDE4DF] rounded-xl border border-[#DDE4DF] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <div className="font-mono text-2xl font-medium text-[#122019] tabular-nums">
            {assignedTruck?.truckNumber ?? '—'}
          </div>
          <div className="mt-0.5 text-xs text-[#4E6056]">{driver?.name ?? 'Assigned truck'}</div>
        </div>
        <div className="px-5 py-4">
          <div className="font-mono text-2xl font-medium text-[#B45309] tabular-nums">
            {pendingToClaimReports.length}
          </div>
          <div className="mt-0.5 text-xs text-[#4E6056]">Pending to claim</div>
        </div>
        <div className="px-5 py-4">
          <div className="font-mono text-2xl font-medium text-[#0F6A43] tabular-nums">
            {fullJourney.totalKm.toFixed(2)} km
          </div>
          <div className="mt-0.5 text-xs text-[#4E6056]">
            Full route ({fullJourney.stops.length} stops + disposal)
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="font-mono text-2xl font-medium text-[#15803D] tabular-nums">
            {myCompletedCount}
          </div>
          <div className="mt-0.5 text-xs text-[#4E6056]">Collected today</div>
        </div>
      </div>

      {/* Pending Citizen Reports Waiting for Collector Claim */}
      {pendingToClaimReports.length > 0 && (
        <section className="mb-6 rounded-xl border border-[#DDE4DF] bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#122019]">
                Pending Citizen Reports ({pendingToClaimReports.length})
              </h2>
              <p className="text-xs text-[#4E6056]">
                Citizen reports stay Pending until a Garbage Collector claims them onto their route.
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {pendingToClaimReports.map((rep) => {
              const citizen = getUserById(rep.reportedBy);
              const isNearestToMe = driver && rep.assignedDriverId === driver.uid;
              return (
                <div
                  key={rep.id}
                  className={`flex gap-3 rounded-lg border p-3.5 ${
                    isNearestToMe
                      ? 'border-[#0F6A43]/40 bg-[#F4FAF6]'
                      : 'border-[#E6ECE8] bg-[#FAFBF9]'
                  }`}
                >
                  <SafeImage
                    src={rep.imageURL}
                    alt={rep.title}
                    className="h-16 w-20 shrink-0 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#B45309]">Pending</span>
                      {isNearestToMe && (
                        <span className="font-semibold text-[#0F6A43]">· Nearest to you</span>
                      )}
                      {rep.distanceKm !== undefined && isNearestToMe && (
                        <span className="font-mono text-[#4E6056]">
                          ({rep.distanceKm.toFixed(2)} km)
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-sm font-semibold text-[#122019]">
                      {rep.title}
                    </div>
                    <div className="truncate text-xs text-[#4E6056]">
                      {rep.location.address || getAreaName(rep.areaId)}
                      {citizen ? ` · ${citizen.name}` : ''}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => collectorClaimReport(rep.id)}
                        className="rounded-md bg-[#0F6A43] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B5234]"
                      >
                        Claim Report
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Split: Full Route Map + Step-by-Step Journey List */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#DDE4DF] bg-white p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#122019]">
                <Route className="h-4 w-4 text-[#0F6A43]" aria-hidden="true" />
                Full collection path on map
              </h2>
              <p className="text-xs text-[#4E6056]">
                Depot → stops in nearest sequence → {fullJourney.disposalSite.name}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#4E6056]">
              <span className="inline-flex items-center gap-1">
                <Truck className="h-3.5 w-3.5 text-[#0F6A43]" aria-hidden="true" /> Start
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" /> Report
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" /> Checkpoint
              </span>
              <span className="inline-flex items-center gap-1">
                <Flag className="h-3.5 w-3.5 text-[#122019]" aria-hidden="true" /> End
              </span>
            </div>
          </div>

          <KarachiMap
            center={[startCoords.lat, startCoords.lng]}
            zoom={11}
            markers={mapMarkers}
            polylines={polylines}
            fitToContent
            className="h-[420px] w-full"
          />

          {/* Active Departure Banner */}
          {activeTrip && (
            <div className="mt-5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <TripStatusText status={activeTrip.status} />
                <span className="font-mono text-xs text-[#166534]">
                  Started {formatDateTime(activeTrip.startedAt)}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#122019]">
                Heading to: {activeTrip.targetTitle || getAreaName(activeTrip.areaId)}
              </p>
              <p className="mt-0.5 text-xs text-[#166534]">
                Citizens in {getAreaName(activeTrip.areaId)} alerted ({activeTrip.notifiedCount}{' '}
                total alerts sent on this trip).
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => completeTrip(activeTrip.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6A43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5234]"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Finish Full Trip
                </button>
                <button
                  type="button"
                  onClick={() => cancelTrip(activeTrip.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-white px-4 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Cancel Trip & Notify
                </button>
              </div>
            </div>
          )}

          {/* Quick Depart to Any New Area */}
          <div className="mt-5 flex flex-col gap-3 border-t border-[#E6ECE8] pt-5 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="quick-depart-area"
                className="block text-xs font-medium text-[#122019]"
              >
                Leave for a new area (alerts {selectedAreaCitizens} citizen
                {selectedAreaCitizens === 1 ? '' : 's'} immediately)
              </label>
              <select
                id="quick-depart-area"
                value={nextAreaId}
                onChange={(e) => setNextAreaId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] bg-white px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              >
                {activeAreas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name} ({area.district})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleDepartToArea}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0F6A43] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B5234]"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              Depart & Alert Area
            </button>
          </div>
        </section>

        {/* Full Ordered Route Journey List */}
        <section className="flex flex-col rounded-xl border border-[#DDE4DF] bg-white p-5 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-[#122019]">
            Route schedule list
          </h2>
          <p className="mt-0.5 text-xs text-[#4E6056]">
            Exact stop-by-stop path your truck will travel from start to disposal site.
          </p>

          <ol className="mt-4 max-h-[540px] space-y-3 overflow-y-auto pr-1">
            {/* Start Node */}
            <li className="rounded-lg border border-[#DDE4DF] bg-[#F4FAF6] p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F6A43] text-white">
                  <Truck className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#0F6A43]">Start · Depot</div>
                  <div className="truncate text-sm font-semibold text-[#122019]">
                    {startCoords.address || 'Collector Starting Depot'}
                  </div>
                </div>
              </div>
            </li>

            {/* Ordered Pickup & Area Checkpoint Stops */}
            {fullJourney.stops.map((stop) => {
              const citizen = stop.report ? getUserById(stop.report.reportedBy) : undefined;
              const isReport = stop.kind === 'REPORT';
              const isActiveTarget =
                activeTrip?.targetTitle === stop.title && activeTrip.areaId === stop.areaId;

              return (
                <li
                  key={stop.id}
                  className={`rounded-lg border p-3.5 ${
                    isActiveTarget
                      ? 'border-[#0F6A43] bg-[#F4FAF6]'
                      : 'border-[#E6ECE8] bg-[#FAFBF9]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold text-white ${
                        isReport ? 'bg-[#B45309]' : 'bg-[#0369A1]'
                      }`}
                    >
                      {stop.order}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                        <span
                          className={`font-semibold ${
                            isReport ? 'text-[#B45309]' : 'text-[#0369A1]'
                          }`}
                        >
                          {isReport ? 'Citizen Report' : 'Area Checkpoint'}
                        </span>
                        <span className="font-mono text-[#4E6056] tabular-nums">
                          +{stop.legKm.toFixed(2)} km (total {stop.cumulativeKm.toFixed(2)})
                        </span>
                      </div>

                      <div className="mt-0.5 text-sm font-semibold text-[#122019]">
                        {stop.title}
                      </div>
                      <div className="text-xs text-[#4E6056]">
                        {stop.address} · {getAreaName(stop.areaId)}
                      </div>
                      {citizen && (
                        <div className="mt-0.5 text-xs text-[#64746B]">
                          Reported by {citizen.name}
                        </div>
                      )}

                      {stop.report && (
                        <SafeImage
                          src={stop.report.imageURL}
                          alt={stop.title}
                          className="mt-2 h-14 w-20 rounded object-cover"
                        />
                      )}

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleDepartToStop(stop)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#0F6A43] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F6A43] hover:bg-[#EAF3EE]"
                        >
                          <Bell className="h-3 w-3" aria-hidden="true" />
                          {isActiveTarget ? 'Alert Citizens Again' : 'Depart Here & Alert'}
                        </button>
                        {stop.report && (
                          <button
                            type="button"
                            onClick={() => collectorMarkCollected(stop.report!.id)}
                            className="rounded-md bg-[#0F6A43] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B5234]"
                          >
                            Mark Collected
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}

            {/* End Transfer / Disposal Destination */}
            <li className="rounded-lg border border-[#CBD6CF] bg-[#F3F6F4] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#122019] text-white">
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#122019]">
                      End · Waste Transfer Site
                    </div>
                    <div className="truncate text-sm font-semibold text-[#122019]">
                      {fullJourney.disposalSite.name}
                    </div>
                    <div className="text-xs text-[#4E6056]">
                      {fullJourney.disposalSite.address}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xs text-[#4E6056] tabular-nums">
                  +{fullJourney.finalLegKm.toFixed(2)} km
                </span>
              </div>
            </li>
          </ol>

          <div className="mt-4 border-t border-[#E6ECE8] pt-3">
            <div className="text-xs font-semibold text-[#4E6056]">Recent trips</div>
            <div className="mt-1.5 divide-y divide-[#E6ECE8]">
              {driverTrips.slice(0, 2).map((trip) => (
                <div key={trip.id} className="flex items-center justify-between py-1.5 text-xs">
                  <span className="truncate text-[#122019]">
                    {trip.targetTitle || getAreaName(trip.areaId)}
                  </span>
                  <TripStatusText status={trip.status} />
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};
