import { Area, HeatInfo, SystemSettings } from '../types';

export const IMAGES = {
  heroCivic: '/src/assets/images/hero_karachi_civic_1798142141701.jpg',
  volunteers: '/src/assets/images/cleanup_volunteers_1798142142156.jpg',
  wastePile: '/src/assets/images/waste_report_pile_1798142142225.jpg',
  wasteStreet: '/src/assets/images/waste_report_street_1798142141322.jpg',
  afterClean: '/src/assets/images/after_cleanup_clean_1798142142999.jpg',
  waterShade: '/src/assets/images/shade_water_kiosk_1798142143529.jpg',
};

export interface DisposalSite {
  id: string;
  name: string;
  kind: 'TRANSFER_STATION' | 'LANDFILL';
  address: string;
  lat: number;
  lng: number;
}

export const DISPOSAL_SITES: DisposalSite[] = [
  {
    id: 'site-jam-chakro',
    name: 'Jam Chakro Waste Transfer & Landfill Site',
    kind: 'LANDFILL',
    address: 'Surjani / Manghopir Road, Karachi West',
    lat: 25.0068,
    lng: 67.0225,
  },
  {
    id: 'site-sharafi-goth',
    name: 'Sharafi Goth Garbage Transfer Station',
    kind: 'TRANSFER_STATION',
    address: 'Landhi / Korangi Industrial Belt, Karachi East',
    lat: 24.8552,
    lng: 67.1856,
  },
];

export interface RouteCheckpoint {
  id: string;
  areaId: string;
  title: string;
  address: string;
  lat: number;
  lng: number;
  scheduledTime: string;
}

export const ROUTE_CHECKPOINTS: RouteCheckpoint[] = [
  {
    id: 'cp-clifton-1',
    areaId: 'area-clifton',
    title: 'Clifton Block 4 Community Collection Point',
    address: 'Near Teen Talwar Link Road',
    lat: 24.8235,
    lng: 67.0324,
    scheduledTime: '08:30 AM',
  },
  {
    id: 'cp-pechs-1',
    areaId: 'area-pechs',
    title: 'Tariq Road Commercial Bin Station',
    address: 'PECHS Block 2, Main Boulevard',
    lat: 24.8719,
    lng: 67.0589,
    scheduledTime: '09:15 AM',
  },
  {
    id: 'cp-gulshan-1',
    areaId: 'area-gulshan',
    title: 'Gulshan Block 7 Transfer Skip',
    address: 'Opposite Civic Centre Avenue',
    lat: 24.9182,
    lng: 67.0941,
    scheduledTime: '10:00 AM',
  },
];

// Reference Karachi neighborhood list (used for dropdowns & one-click Admin area setup)
export const KARACHI_AREA_PRESETS: Area[] = [
  {
    id: 'area-clifton',
    name: 'Clifton Block 4 & 5',
    district: 'South',
    center: { lat: 24.8138, lng: 67.0299 },
    active: true,
  },
  {
    id: 'area-pechs',
    name: 'PECHS Block 2 & 6',
    district: 'East',
    center: { lat: 24.8716, lng: 67.0641 },
    active: true,
  },
  {
    id: 'area-gulshan',
    name: 'Gulshan-e-Iqbal Block 7',
    district: 'East',
    center: { lat: 24.918, lng: 67.0971 },
    active: true,
  },
  {
    id: 'area-north-nazimabad',
    name: 'North Nazimabad Block H',
    district: 'Central',
    center: { lat: 24.9372, lng: 67.0422 },
    active: true,
  },
  {
    id: 'area-saddar',
    name: 'Saddar & Empress Market',
    district: 'South',
    center: { lat: 24.8615, lng: 67.027 },
    active: true,
  },
  {
    id: 'area-korangi',
    name: 'Korangi No. 4',
    district: 'Korangi',
    center: { lat: 24.8321, lng: 67.1319 },
    active: true,
  },
  {
    id: 'area-dha-6',
    name: 'DHA Phase 6',
    district: 'South',
    center: { lat: 24.8058, lng: 67.0719 },
    active: true,
  },
];

export const DEFAULT_SETTINGS: SystemSettings = {
  requireAdminVerification: true,
  truckComingTemplate:
    'Garbage truck {truckNumber} is on its way to {area}. Please keep your garbage ready.',
  tripCancelledTemplate:
    'The scheduled trip by truck {truckNumber} to {area} has been cancelled. We will alert you when the next trip leaves.',
  weatherProviderLabel: 'Karachi Advisory Reference (connect live weather API in production)',
  citySupportPhone: '+92 21 111 722 352',
  pushBatchSize: 500,
};

export const DEFAULT_HEAT_INFO: HeatInfo = {
  temperatureC: 36,
  feelsLikeC: 40,
  humidityPct: 58,
  uvIndex: 8,
  windKph: 18,
  advisoryLevel: 'High Heat',
  advisorySummary:
    'Stay hydrated and avoid peak afternoon sun exposure (12:00 PM – 4:00 PM) during outdoor cleanup drives.',
  provider: 'Karachi Safety Guidance Reference',
  updatedAt: new Date().toISOString(),
  guidance: [
    'Schedule community cleanup drives before 10:30 AM or after 4:30 PM.',
    'Carry refillable water bottles and take shaded breaks every 25 minutes.',
    'Wear light cotton clothing, gloves, and closed shoes around roadside waste.',
    'Watch for dizziness, nausea, or cramps and move to shade immediately.',
  ],
  hourlyForecast: [
    { hour: '9 AM', tempC: 31, feelsC: 34 },
    { hour: '12 PM', tempC: 36, feelsC: 40 },
    { hour: '3 PM', tempC: 37, feelsC: 41 },
    { hour: '6 PM', tempC: 33, feelsC: 36 },
  ],
};
