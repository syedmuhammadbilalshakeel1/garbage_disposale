import { GarbageReport, GeoPoint, User } from '../types';

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const dist = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  return Number(dist.toFixed(2));
}

export function findNearestDriver(
  target: GeoPoint,
  users: User[]
): { driver: User; km: number } | null {
  const drivers = users.filter(
    (u) => u.role === 'DRIVER' && u.accountStatus === 'ACTIVE' && u.currentLocation
  );
  if (drivers.length === 0) return null;

  let best = drivers[0];
  let bestKm = distanceKm(target, best.currentLocation!);

  for (let i = 1; i < drivers.length; i += 1) {
    const candidate = drivers[i];
    const km = distanceKm(target, candidate.currentLocation!);
    if (km < bestKm) {
      best = candidate;
      bestKm = km;
    }
  }

  return { driver: best, km: bestKm };
}

export interface RouteStop {
  order: number;
  report: GarbageReport;
  legKm: number;
  cumulativeKm: number;
}

export function buildOptimizedRoute(
  start: { lat: number; lng: number },
  reports: GarbageReport[]
): { stops: RouteStop[]; totalKm: number; path: [number, number][] } {
  const remaining = [...reports];
  const stops: RouteStop[] = [];
  const path: [number, number][] = [[start.lat, start.lng]];

  let current = start;
  let totalKm = 0;

  while (remaining.length > 0) {
    let nearestIdx = 0;
    let nearestKm = distanceKm(current, remaining[0].location);

    for (let i = 1; i < remaining.length; i += 1) {
      const candidateKm = distanceKm(current, remaining[i].location);
      if (candidateKm < nearestKm) {
        nearestIdx = i;
        nearestKm = candidateKm;
      }
    }

    const [nextReport] = remaining.splice(nearestIdx, 1);
    totalKm = Number((totalKm + nearestKm).toFixed(2));
    stops.push({
      order: stops.length + 1,
      report: nextReport,
      legKm: nearestKm,
      cumulativeKm: totalKm,
    });
    path.push([nextReport.location.lat, nextReport.location.lng]);
    current = nextReport.location;
  }

  return { stops, totalKm, path };
}
