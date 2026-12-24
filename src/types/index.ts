export type Role = 'CITIZEN' | 'VOLUNTEER' | 'DRIVER' | 'ADMIN';

export type AccountStatus = 'ACTIVE' | 'DISABLED';

export type ReportStatus =
  | 'PENDING'
  | 'CLAIMED'
  | 'IN_PROGRESS'
  | 'PENDING_VERIFICATION'
  | 'COMPLETED'
  | 'INVALID';

export type ReportCategory =
  | 'Overflowing Bin'
  | 'Roadside Waste Pile'
  | 'Plastic & Litter'
  | 'Construction Debris'
  | 'Blocked Drain'
  | 'Market Waste';

export type TripStatus = 'STARTED' | 'COMPLETED' | 'CANCELLED';

export type LocationType = 'WATER' | 'SHADE';

export type NotificationType = 'TRUCK_COMING' | 'TRIP_CANCELLED' | 'REPORT_ASSIGNED';

export interface GeoPoint {
  lat: number;
  lng: number;
  address?: string;
}

export interface User {
  uid: string;
  name: string;
  email: string;
  password?: string;
  phone: string;
  role: Role;
  photoURL?: string;
  areaId: string;
  currentLocation?: GeoPoint;
  createdByAdmin?: boolean;
  alertsEnabled: boolean;
  pushSupported: boolean;
  createdAt: string;
  accountStatus: AccountStatus;
}

export interface ReportStatusEvent {
  status: ReportStatus;
  label: string;
  note: string;
  actorName: string;
  timestamp: string;
}

export interface GarbageReport {
  id: string;
  title: string;
  description: string;
  category: ReportCategory;
  imageURL: string;
  location: GeoPoint;
  areaId: string;
  status: ReportStatus;
  reportedBy: string;
  claimedBy?: string;
  assignedDriverId?: string;
  distanceKm?: number;
  collectedAt?: string;
  createdAt: string;
  updatedAt: string;
  timeline: ReportStatusEvent[];
}

export interface CleanupRecord {
  id: string;
  reportId: string;
  volunteerId: string;
  status: 'PENDING_VERIFICATION' | 'APPROVED' | 'COMPLETED';
  beforeImageURL: string;
  afterImageURL: string;
  completionNote: string;
  createdAt: string;
  completedAt: string;
}

export interface SafetyLocation {
  id: string;
  name: string;
  type: LocationType;
  description: string;
  hours: string;
  areaId: string;
  location: GeoPoint;
  active: boolean;
}

export interface Area {
  id: string;
  name: string;
  district: string;
  center: { lat: number; lng: number };
  active: boolean;
}

export interface Truck {
  id: string;
  truckNumber: string;
  label: string;
  capacityTons: number;
  driverId: string | null;
  activeTripId: string | null;
  active: boolean;
}

export interface Trip {
  id: string;
  truckId: string;
  truckNumber: string;
  driverId: string;
  areaId: string;
  targetTitle?: string;
  status: TripStatus;
  notifiedCount: number;
  startedAt: string;
  endedAt?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  tripId: string;
  reportId?: string;
  areaId?: string;
  type: NotificationType;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface HeatInfo {
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  uvIndex: number;
  windKph: number;
  advisoryLevel: 'Moderate' | 'Caution' | 'High Heat' | 'Extreme';
  advisorySummary: string;
  provider: string;
  updatedAt: string;
  guidance: string[];
  hourlyForecast: { hour: string; tempC: number; feelsC: number }[];
}

export interface SystemSettings {
  requireAdminVerification: boolean;
  truckComingTemplate: string;
  tripCancelledTemplate: string;
  weatherProviderLabel: string;
  citySupportPhone: string;
  pushBatchSize: number;
}

export type CleanupServiceStatus = 'SCHEDULED' | 'ACTIVE' | 'COMPLETED';

export interface CleanupService {
  id: string;
  userName: string;
  timing: string;
  areaId: string;
  locationDirection: string;
  headName: string;
  mopperCount: number;
  mopperNames: string;
  status: CleanupServiceStatus;
  createdAt: string;
  updatedAt: string;
}
