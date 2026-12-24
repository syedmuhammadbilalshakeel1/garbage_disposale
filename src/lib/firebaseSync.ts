import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AppNotification,
  Area,
  CleanupRecord,
  CleanupService,
  CleanupServiceStatus,
  GarbageReport,
  ReportStatus,
  Role,
  SafetyLocation,
  SystemSettings,
  Trip,
  Truck,
  User,
} from '../types';
import { DEFAULT_SETTINGS, KARACHI_AREA_PRESETS } from '../data/constants';

const BOOTSTRAPPED_ADMIN_EMAIL = 'bilalshakeelm@gmail.com';
const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;
const SAFE_IMG_RE = /^(https:\/\/|\/src\/assets\/).*/;

function isoFromTimestamp(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function assertSafeId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  if (!cleaned || !SAFE_ID_RE.test(cleaned)) {
    throw new Error('Invalid document identifier.');
  }
  return cleaned;
}

function sanitizeImageUrl(url: string): string {
  if (SAFE_IMG_RE.test(url) && url.length <= 1000) {
    return url;
  }
  return '/src/assets/images/waste_report_pile_1798142142225.jpg';
}

export interface InitialProfileOverrides {
  name?: string;
  phone?: string;
  areaId?: string;
}

const inFlightProfileEnsures = new Map<string, Promise<User>>();

export function ensureFirebaseUserProfile(
  fbUser: FirebaseUser,
  overrides?: InitialProfileOverrides
): Promise<User> {
  const uid = assertSafeId(fbUser.uid);
  const existing = inFlightProfileEnsures.get(uid);
  if (existing) return existing;

  const task = ensureFirebaseUserProfileInternal(fbUser, uid, overrides).finally(() => {
    inFlightProfileEnsures.delete(uid);
  });
  inFlightProfileEnsures.set(uid, task);
  return task;
}

async function ensureFirebaseUserProfileInternal(
  fbUser: FirebaseUser,
  uid: string,
  overrides?: InitialProfileOverrides
): Promise<User> {
  const isBootstrappedAdmin =
    fbUser.emailVerified && fbUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
  const userPath = `users/${uid}`;

  let snap;
  try {
    snap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    const data = snap.data();
    if (isBootstrappedAdmin && data.role === 'ADMIN') {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', uid));
        if (!adminSnap.exists()) {
          await setDoc(doc(db, 'admins', uid), {
            uid,
            email: clampStr(fbUser.email || BOOTSTRAPPED_ADMIN_EMAIL, 200),
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        console.warn('Could not sync admins presence doc:', error);
      }
    }
    return {
      uid: String(data.uid),
      name: String(data.name || fbUser.displayName || 'Citizen'),
      email: String(data.email || fbUser.email || ''),
      phone: String(data.phone || ''),
      role: (data.role as Role) || (isBootstrappedAdmin ? 'ADMIN' : 'CITIZEN'),
      photoURL: data.photoURL ? String(data.photoURL) : undefined,
      areaId: String(data.areaId || 'area-gulshan'),
      alertsEnabled: Boolean(data.alertsEnabled),
      pushSupported: Boolean(data.pushSupported),
      createdAt: isoFromTimestamp(data.createdAt),
      accountStatus: data.accountStatus === 'DISABLED' ? 'DISABLED' : 'ACTIVE',
    };
  }

  const role: Role = isBootstrappedAdmin ? 'ADMIN' : 'CITIZEN';
  const rawName =
    overrides?.name || fbUser.displayName || fbUser.email?.split('@')[0] || 'Karachi Citizen';
  const safeAreaId = overrides?.areaId ? assertSafeId(overrides.areaId) : 'area-gulshan';
  const profilePayload: Record<string, unknown> = {
    uid,
    name: clampStr(rawName, 100) || 'Karachi Citizen',
    email: clampStr(fbUser.email || '', 200),
    phone: clampStr(overrides?.phone || '', 32),
    role,
    areaId: safeAreaId,
    alertsEnabled: true,
    pushSupported: true,
    accountStatus: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (fbUser.photoURL && SAFE_IMG_RE.test(fbUser.photoURL) && fbUser.photoURL.length <= 1000) {
    profilePayload.photoURL = fbUser.photoURL;
  }

  try {
    await setDoc(doc(db, 'users', uid), profilePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  if (isBootstrappedAdmin) {
    try {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: clampStr(fbUser.email || BOOTSTRAPPED_ADMIN_EMAIL, 200),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `admins/${uid}`);
    }
  }

  return {
    uid,
    name: String(profilePayload.name),
    email: String(profilePayload.email),
    phone: String(profilePayload.phone),
    role,
    photoURL: profilePayload.photoURL ? String(profilePayload.photoURL) : undefined,
    areaId: safeAreaId,
    alertsEnabled: true,
    pushSupported: true,
    createdAt: new Date().toISOString(),
    accountStatus: 'ACTIVE',
  };
}

export interface HydratedFirestoreData {
  areas: Area[];
  locations: SafetyLocation[];
  users: User[];
  trucks: Truck[];
  trips: Trip[];
  reports: GarbageReport[];
  cleanups: CleanupRecord[];
  cleanupServices: CleanupService[];
  notifications: AppNotification[];
  settings: SystemSettings;
}

export async function loadPublicAreasAndLocations(): Promise<{
  areas: Area[];
  locations: SafetyLocation[];
}> {
  const [areasSnap, locSnap] = await Promise.all([
    getDocs(query(collection(db, 'areas'), where('active', '==', true), limit(50))),
    getDocs(query(collection(db, 'locations'), where('active', '==', true), limit(50))),
  ]);
  return {
    areas: areasSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name),
        district: String(data.district),
        center: { lat: Number(data.centerLat), lng: Number(data.centerLng) },
        active: Boolean(data.active),
      };
    }),
    locations: locSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name),
        type: data.type === 'SHADE' ? 'SHADE' : 'WATER',
        description: String(data.description),
        hours: String(data.hours),
        areaId: String(data.areaId),
        location: {
          lat: Number(data.lat),
          lng: Number(data.lng),
          address: data.address ? String(data.address) : undefined,
        },
        active: Boolean(data.active),
      };
    }),
  };
}

export async function loadFirestoreSnapshotForUser(user: User): Promise<HydratedFirestoreData> {
  const isAdmin = user.role === 'ADMIN';
  const result: HydratedFirestoreData = {
    areas: [],
    locations: [],
    users: [user],
    trucks: [],
    trips: [],
    reports: [],
    cleanups: [],
    cleanupServices: [],
    notifications: [],
    settings: DEFAULT_SETTINGS,
  };

  try {
    const areasQ = isAdmin
      ? query(collection(db, 'areas'), limit(50))
      : query(collection(db, 'areas'), where('active', '==', true), limit(50));
    const areasSnap = await getDocs(areasQ);
    result.areas = areasSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name),
        district: String(data.district),
        center: { lat: Number(data.centerLat), lng: Number(data.centerLng) },
        active: Boolean(data.active),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'areas');
  }

  try {
    const locQ = isAdmin
      ? query(collection(db, 'locations'), limit(50))
      : query(collection(db, 'locations'), where('active', '==', true), limit(50));
    const locSnap = await getDocs(locQ);
    result.locations = locSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name),
        type: data.type === 'SHADE' ? 'SHADE' : 'WATER',
        description: String(data.description),
        hours: String(data.hours),
        areaId: String(data.areaId),
        location: {
          lat: Number(data.lat),
          lng: Number(data.lng),
          address: data.address ? String(data.address) : undefined,
        },
        active: Boolean(data.active),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'locations');
  }

  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'global'));
    if (settingsSnap.exists()) {
      const d = settingsSnap.data();
      result.settings = {
        requireAdminVerification: Boolean(d.requireAdminVerification),
        truckComingTemplate: String(d.truckComingTemplate),
        tripCancelledTemplate: String(d.tripCancelledTemplate),
        weatherProviderLabel: String(d.weatherProviderLabel),
        citySupportPhone: String(d.citySupportPhone),
        pushBatchSize: Number(d.pushBatchSize || 500),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/global');
  }

  try {
    const notQ = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      limit(50)
    );
    const notSnap = await getDocs(notQ);
    result.notifications = notSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId),
          tripId: String(data.tripId),
          reportId: data.reportId ? String(data.reportId) : undefined,
          areaId: data.areaId ? String(data.areaId) : undefined,
          type: data.type,
          message: String(data.message),
          read: Boolean(data.read),
          createdAt: isoFromTimestamp(data.createdAt),
        } as AppNotification;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }

  try {
    const drvQ = isAdmin
      ? query(collection(db, 'driverProfiles'), limit(50))
      : query(collection(db, 'driverProfiles'), where('active', '==', true), limit(50));
    const drvSnap = await getDocs(drvQ);
    const driversAsUsers: User[] = drvSnap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        name: String(data.name),
        email: '',
        phone: '',
        role: 'DRIVER',
        areaId: String(data.areaId),
        currentLocation: {
          lat: Number(data.lat),
          lng: Number(data.lng),
          address: data.address ? String(data.address) : undefined,
        },
        alertsEnabled: true,
        pushSupported: true,
        createdAt: isoFromTimestamp(data.updatedAt),
        accountStatus: data.active ? 'ACTIVE' : 'DISABLED',
      };
    });

    if (isAdmin) {
      const usersSnap = await getDocs(query(collection(db, 'users'), limit(50)));
      result.users = usersSnap.docs.map((d) => {
        const data = d.data();
        const drvMatch = driversAsUsers.find((drv) => drv.uid === d.id);
        return {
          uid: d.id,
          name: String(data.name),
          email: String(data.email),
          phone: String(data.phone || ''),
          role: data.role as Role,
          photoURL: data.photoURL ? String(data.photoURL) : undefined,
          areaId: String(data.areaId),
          currentLocation: drvMatch?.currentLocation,
          createdByAdmin: Boolean(data.createdByAdmin),
          alertsEnabled: Boolean(data.alertsEnabled),
          pushSupported: Boolean(data.pushSupported),
          createdAt: isoFromTimestamp(data.createdAt),
          accountStatus: data.accountStatus === 'DISABLED' ? 'DISABLED' : 'ACTIVE',
        };
      });
    } else {
      const merged = [user];
      for (const d of driversAsUsers) {
        if (d.uid !== user.uid) merged.push(d);
      }
      result.users = merged;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, isAdmin ? 'users' : 'driverProfiles');
  }

  try {
    const reportsQ = isAdmin
      ? query(collection(db, 'reports'), limit(50))
      : user.role === 'DRIVER'
        ? query(collection(db, 'reports'), where('assignedDriverId', '==', user.uid), limit(50))
        : user.role === 'VOLUNTEER'
          ? query(collection(db, 'reports'), where('status', '==', 'PENDING'), limit(50))
          : query(collection(db, 'reports'), where('reportedBy', '==', user.uid), limit(50));
    const repSnap = await getDocs(reportsQ);
    const reports: GarbageReport[] = repSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title),
          description: String(data.description),
          category: data.category,
          imageURL: String(data.imageURL),
          location: {
            lat: Number(data.lat),
            lng: Number(data.lng),
            address: data.address ? String(data.address) : undefined,
          },
          areaId: String(data.areaId),
          status: data.status,
          reportedBy: String(data.reportedBy),
          claimedBy: data.claimedBy ? String(data.claimedBy) : undefined,
          assignedDriverId: data.assignedDriverId ? String(data.assignedDriverId) : undefined,
          distanceKm: data.distanceKm !== undefined ? Number(data.distanceKm) : undefined,
          collectedAt: data.collectedAt ? isoFromTimestamp(data.collectedAt) : undefined,
          createdAt: isoFromTimestamp(data.createdAt),
          updatedAt: isoFromTimestamp(data.updatedAt),
          timeline: [],
        } as GarbageReport;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (user.role === 'VOLUNTEER' || user.role === 'DRIVER') {
      const extraQ =
        user.role === 'VOLUNTEER'
          ? query(collection(db, 'reports'), where('claimedBy', '==', user.uid), limit(50))
          : query(collection(db, 'reports'), where('status', '==', 'PENDING'), limit(50));
      const claimedSnap = await getDocs(extraQ);
      for (const d of claimedSnap.docs) {
        if (!reports.some((r) => r.id === d.id)) {
          const data = d.data();
          reports.push({
            id: d.id,
            title: String(data.title),
            description: String(data.description),
            category: data.category,
            imageURL: String(data.imageURL),
            location: {
              lat: Number(data.lat),
              lng: Number(data.lng),
              address: data.address ? String(data.address) : undefined,
            },
            areaId: String(data.areaId),
            status: data.status,
            reportedBy: String(data.reportedBy),
            claimedBy: data.claimedBy ? String(data.claimedBy) : undefined,
            assignedDriverId: data.assignedDriverId ? String(data.assignedDriverId) : undefined,
            distanceKm: data.distanceKm !== undefined ? Number(data.distanceKm) : undefined,
            collectedAt: data.collectedAt ? isoFromTimestamp(data.collectedAt) : undefined,
            createdAt: isoFromTimestamp(data.createdAt),
            updatedAt: isoFromTimestamp(data.updatedAt),
            timeline: [],
          } as GarbageReport);
        }
      }
      reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    result.reports = reports;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }

  if (isAdmin || user.role === 'VOLUNTEER') {
    try {
      const clnQ = isAdmin
        ? query(collection(db, 'cleanups'), limit(50))
        : query(collection(db, 'cleanups'), where('volunteerId', '==', user.uid), limit(50));
      const clnSnap = await getDocs(clnQ);
      result.cleanups = clnSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          reportId: String(data.reportId),
          volunteerId: String(data.volunteerId),
          status: data.status,
          beforeImageURL: String(data.beforeImageURL),
          afterImageURL: String(data.afterImageURL),
          completionNote: String(data.completionNote),
          createdAt: isoFromTimestamp(data.createdAt),
          completedAt: isoFromTimestamp(data.updatedAt),
        } as CleanupRecord;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'cleanups');
    }
  }

  if (isAdmin || user.role === 'DRIVER') {
    try {
      const trucksQ = isAdmin
        ? query(collection(db, 'trucks'), limit(50))
        : query(collection(db, 'trucks'), where('driverId', '==', user.uid), limit(20));
      const trkSnap = await getDocs(trucksQ);
      result.trucks = trkSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          truckNumber: String(data.truckNumber),
          label: String(data.label),
          capacityTons: Number(data.capacityTons),
          driverId: data.driverId ? String(data.driverId) : null,
          activeTripId: data.activeTripId ? String(data.activeTripId) : null,
          active: Boolean(data.active),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'trucks');
    }

    try {
      const tripsQ = isAdmin
        ? query(collection(db, 'trips'), limit(50))
        : query(collection(db, 'trips'), where('driverId', '==', user.uid), limit(30));
      const tripSnap = await getDocs(tripsQ);
      result.trips = tripSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            truckId: String(data.truckId),
            truckNumber: String(data.truckNumber),
            driverId: String(data.driverId),
            areaId: String(data.areaId),
            targetTitle: data.targetTitle ? String(data.targetTitle) : undefined,
            status: data.status,
            notifiedCount: Number(data.notifiedCount || 0),
            startedAt: isoFromTimestamp(data.startedAt),
            endedAt: data.endedAt ? isoFromTimestamp(data.endedAt) : undefined,
          } as Trip;
        })
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'trips');
    }
  }

  try {
    const svcSnap = await getDocs(query(collection(db, 'cleanupServices'), limit(50)));
    result.cleanupServices = svcSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userName: String(data.userName || ''),
          timing: String(data.timing || ''),
          areaId: String(data.areaId || 'area-gulshan'),
          locationDirection: String(data.locationDirection || ''),
          headName: String(data.headName || ''),
          mopperCount: Number(data.mopperCount || 1),
          mopperNames: String(data.mopperNames || ''),
          status: (data.status === 'ACTIVE' || data.status === 'COMPLETED'
            ? data.status
            : 'SCHEDULED') as CleanupServiceStatus,
          createdAt: isoFromTimestamp(data.createdAt),
          updatedAt: isoFromTimestamp(data.updatedAt),
        } as CleanupService;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'cleanupServices');
  }

  return result;
}

export async function addKarachiReferenceAreasToFirestore(): Promise<Area[]> {
  const batch = writeBatch(db);
  for (const area of KARACHI_AREA_PRESETS) {
    const id = assertSafeId(area.id);
    batch.set(
      doc(db, 'areas', id),
      {
        id,
        name: clampStr(area.name, 100),
        district: clampStr(area.district, 80),
        centerLat: area.center.lat,
        centerLng: area.center.lng,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
  try {
    await batch.commit();
    return KARACHI_AREA_PRESETS;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'areas');
  }
}

export async function persistArea(area: Area, isNew: boolean): Promise<void> {
  const id = assertSafeId(area.id);
  try {
    if (isNew) {
      await setDoc(doc(db, 'areas', id), {
        id,
        name: clampStr(area.name, 100),
        district: clampStr(area.district, 80),
        centerLat: area.center.lat,
        centerLng: area.center.lng,
        active: area.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'areas', id), {
        name: clampStr(area.name, 100),
        district: clampStr(area.district, 80),
        centerLat: area.center.lat,
        centerLng: area.center.lng,
        active: area.active,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `areas/${id}`);
  }
}

export async function persistTruck(truck: Truck, isNew: boolean): Promise<void> {
  const id = assertSafeId(truck.id);
  try {
    if (isNew) {
      await setDoc(doc(db, 'trucks', id), {
        id,
        truckNumber: clampStr(truck.truckNumber, 40),
        label: clampStr(truck.label, 120),
        capacityTons: Math.min(50, Math.max(0.5, Number(truck.capacityTons) || 5)),
        driverId: truck.driverId ? assertSafeId(truck.driverId) : null,
        activeTripId: truck.activeTripId ? assertSafeId(truck.activeTripId) : null,
        active: truck.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'trucks', id), {
        truckNumber: clampStr(truck.truckNumber, 40),
        label: clampStr(truck.label, 120),
        capacityTons: Math.min(50, Math.max(0.5, Number(truck.capacityTons) || 5)),
        driverId: truck.driverId ? assertSafeId(truck.driverId) : null,
        activeTripId: truck.activeTripId ? assertSafeId(truck.activeTripId) : null,
        active: truck.active,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `trucks/${id}`);
  }
}

export async function persistDriverTruckTripUpdate(truckId: string, activeTripId: string | null): Promise<void> {
  const id = assertSafeId(truckId);
  try {
    await updateDoc(doc(db, 'trucks', id), {
      activeTripId: activeTripId ? assertSafeId(activeTripId) : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `trucks/${id}`);
  }
}

export async function persistTrip(trip: Trip, isNew: boolean): Promise<void> {
  const id = assertSafeId(trip.id);
  try {
    if (isNew) {
      const payload: Record<string, unknown> = {
        id,
        truckId: assertSafeId(trip.truckId),
        truckNumber: clampStr(trip.truckNumber, 40),
        driverId: assertSafeId(trip.driverId),
        areaId: assertSafeId(trip.areaId),
        status: 'STARTED',
        notifiedCount: Math.max(0, trip.notifiedCount),
        startedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (trip.targetTitle) payload.targetTitle = clampStr(trip.targetTitle, 160);
      await setDoc(doc(db, 'trips', id), payload);
    } else if (trip.status === 'STARTED') {
      const payload: Record<string, unknown> = {
        areaId: assertSafeId(trip.areaId),
        notifiedCount: Math.max(0, trip.notifiedCount),
        updatedAt: serverTimestamp(),
      };
      if (trip.targetTitle) payload.targetTitle = clampStr(trip.targetTitle, 160);
      await updateDoc(doc(db, 'trips', id), payload);
    } else {
      await updateDoc(doc(db, 'trips', id), {
        status: trip.status,
        endedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `trips/${id}`);
  }
}

export async function persistLocation(loc: SafetyLocation, isNew: boolean): Promise<void> {
  const id = assertSafeId(loc.id);
  try {
    if (isNew) {
      await setDoc(doc(db, 'locations', id), {
        id,
        name: clampStr(loc.name, 120),
        type: loc.type,
        description: clampStr(loc.description, 400),
        hours: clampStr(loc.hours, 80),
        areaId: assertSafeId(loc.areaId),
        lat: loc.location.lat,
        lng: loc.location.lng,
        address: clampStr(loc.location.address || '', 200),
        active: loc.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'locations', id), {
        name: clampStr(loc.name, 120),
        type: loc.type,
        description: clampStr(loc.description, 400),
        hours: clampStr(loc.hours, 80),
        areaId: assertSafeId(loc.areaId),
        lat: loc.location.lat,
        lng: loc.location.lng,
        address: clampStr(loc.location.address || '', 200),
        active: loc.active,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `locations/${id}`);
  }
}

export async function deleteLocationInFirestore(id: string): Promise<void> {
  const safeId = assertSafeId(id);
  try {
    await deleteDoc(doc(db, 'locations', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `locations/${safeId}`);
  }
}

export async function persistReportToFirestore(
  report: GarbageReport,
  senderUid: string,
  senderName: string
): Promise<void> {
  const id = assertSafeId(report.id);
  try {
    const payload: Record<string, unknown> = {
      id,
      title: clampStr(report.title, 140),
      description: clampStr(report.description, 1000),
      category: report.category,
      imageURL: sanitizeImageUrl(report.imageURL),
      lat: report.location.lat,
      lng: report.location.lng,
      address: clampStr(report.location.address || '', 200),
      areaId: assertSafeId(report.areaId),
      status: 'PENDING',
      reportedBy: assertSafeId(senderUid),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (report.assignedDriverId) {
      payload.assignedDriverId = assertSafeId(report.assignedDriverId);
    }
    if (typeof report.distanceKm === 'number') {
      payload.distanceKm = report.distanceKm;
    }
    await setDoc(doc(db, 'reports', id), payload);

    const eventId = `evt-${Date.now()}`;
    await setDoc(doc(db, 'reports', id, 'events', eventId), {
      status: 'PENDING',
      label: report.assignedDriverId
        ? 'Report submitted (awaiting collector claim)'
        : 'Report submitted',
      note: clampStr(
        report.timeline[report.timeline.length - 1]?.note || 'Report saved to Firebase.',
        500
      ),
      actorId: assertSafeId(senderUid),
      actorName: clampStr(senderName, 100),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${id}`);
  }
}

export async function persistReportEvent(
  reportId: string,
  status: ReportStatus,
  label: string,
  note: string,
  actorId: string,
  actorName: string
): Promise<void> {
  const safeReportId = assertSafeId(reportId);
  const eventId = `evt-${Date.now()}`;
  try {
    await setDoc(doc(db, 'reports', safeReportId, 'events', eventId), {
      status,
      label: clampStr(label, 120),
      note: clampStr(note, 500),
      actorId: assertSafeId(actorId),
      actorName: clampStr(actorName, 100),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${safeReportId}/events/${eventId}`);
  }
}

export async function persistReportUpdate(
  reportId: string,
  patch: Record<string, unknown>
): Promise<void> {
  const safeId = assertSafeId(reportId);
  try {
    await updateDoc(doc(db, 'reports', safeId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${safeId}`);
  }
}

export async function persistCleanup(cleanup: CleanupRecord): Promise<void> {
  const id = assertSafeId(cleanup.id);
  try {
    await setDoc(doc(db, 'cleanups', id), {
      id,
      reportId: assertSafeId(cleanup.reportId),
      volunteerId: assertSafeId(cleanup.volunteerId),
      status: cleanup.status,
      beforeImageURL: sanitizeImageUrl(cleanup.beforeImageURL),
      afterImageURL: sanitizeImageUrl(cleanup.afterImageURL),
      completionNote: clampStr(cleanup.completionNote, 800),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cleanups/${id}`);
  }
}

export async function persistCleanupApprove(cleanupId: string): Promise<void> {
  const id = assertSafeId(cleanupId);
  try {
    await updateDoc(doc(db, 'cleanups', id), {
      status: 'APPROVED',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cleanups/${id}`);
  }
}

export async function persistNotification(
  notif: AppNotification,
  senderUid: string
): Promise<void> {
  const id = assertSafeId(notif.id);
  try {
    const payload: Record<string, unknown> = {
      id,
      userId: assertSafeId(notif.userId),
      senderId: assertSafeId(senderUid),
      tripId: assertSafeId(notif.tripId),
      type: notif.type,
      message: clampStr(notif.message, 500),
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (notif.reportId) payload.reportId = assertSafeId(notif.reportId);
    if (notif.areaId) payload.areaId = assertSafeId(notif.areaId);
    await setDoc(doc(db, 'notifications', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function persistNotificationRead(id: string, read: boolean): Promise<void> {
  const safeId = assertSafeId(id);
  try {
    await updateDoc(doc(db, 'notifications', safeId), {
      read,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${safeId}`);
  }
}

export async function persistMarkAllNotificationsRead(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const batch = writeBatch(db);
  for (const rawId of ids.slice(0, 50)) {
    const safeId = assertSafeId(rawId);
    batch.update(doc(db, 'notifications', safeId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function persistProfileUpdate(
  uid: string,
  patch: Partial<Pick<User, 'name' | 'phone' | 'areaId' | 'photoURL' | 'alertsEnabled'>>
): Promise<void> {
  const safeUid = assertSafeId(uid);
  const data: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.name !== undefined) data.name = clampStr(patch.name, 100);
  if (patch.phone !== undefined) data.phone = clampStr(patch.phone, 32);
  if (patch.areaId !== undefined) data.areaId = assertSafeId(patch.areaId);
  if (patch.alertsEnabled !== undefined) data.alertsEnabled = Boolean(patch.alertsEnabled);
  if (patch.photoURL !== undefined && SAFE_IMG_RE.test(patch.photoURL)) {
    data.photoURL = clampStr(patch.photoURL, 1000);
  }
  try {
    await updateDoc(doc(db, 'users', safeUid), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export async function persistUserAdminUpdate(
  user: User,
  patch: Partial<Pick<User, 'role' | 'accountStatus' | 'areaId'>>,
  assignedTruckNumber?: string
): Promise<void> {
  const safeUid = assertSafeId(user.uid);
  const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.role !== undefined) updates.role = patch.role;
  if (patch.accountStatus !== undefined) updates.accountStatus = patch.accountStatus;
  if (patch.areaId !== undefined) updates.areaId = assertSafeId(patch.areaId);
  try {
    await updateDoc(doc(db, 'users', safeUid), updates);
    const nextRole = patch.role ?? user.role;
    const nextStatus = patch.accountStatus ?? user.accountStatus;
    if (nextRole === 'DRIVER') {
      await setDoc(
        doc(db, 'driverProfiles', safeUid),
        {
          uid: safeUid,
          name: clampStr(user.name, 100),
          areaId: assertSafeId(patch.areaId ?? user.areaId),
          truckNumber: clampStr(assignedTruckNumber || 'KHI-PENDING', 40),
          lat: user.currentLocation?.lat ?? 24.8607,
          lng: user.currentLocation?.lng ?? 67.0511,
          address: clampStr(user.currentLocation?.address || 'Karachi Depot', 200),
          active: nextStatus === 'ACTIVE',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    if (nextRole === 'ADMIN') {
      const adminRef = doc(db, 'admins', safeUid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: safeUid,
          email: clampStr(user.email, 200),
          createdAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export async function persistNewAdminRecord(adminUser: User): Promise<void> {
  const safeUid = assertSafeId(adminUser.uid);
  const batch = writeBatch(db);
  batch.set(doc(db, 'users', safeUid), {
    uid: safeUid,
    name: clampStr(adminUser.name, 100),
    email: clampStr(adminUser.email, 200),
    phone: clampStr(adminUser.phone, 32),
    role: 'ADMIN',
    areaId: assertSafeId(adminUser.areaId),
    createdByAdmin: true,
    alertsEnabled: true,
    pushSupported: true,
    accountStatus: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'admins', safeUid), {
    uid: safeUid,
    email: clampStr(adminUser.email, 200),
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${safeUid}`);
  }
}

export async function persistNewDriverRecord(
  driver: User,
  truck: Truck
): Promise<void> {
  const safeUid = assertSafeId(driver.uid);
  const safeTruckId = assertSafeId(truck.id);
  const batch = writeBatch(db);
  batch.set(doc(db, 'users', safeUid), {
    uid: safeUid,
    name: clampStr(driver.name, 100),
    email: clampStr(driver.email, 200),
    phone: clampStr(driver.phone, 32),
    role: 'DRIVER',
    areaId: assertSafeId(driver.areaId),
    createdByAdmin: true,
    alertsEnabled: true,
    pushSupported: true,
    accountStatus: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'driverProfiles', safeUid), {
    uid: safeUid,
    name: clampStr(driver.name, 100),
    areaId: assertSafeId(driver.areaId),
    truckNumber: clampStr(truck.truckNumber, 40),
    lat: driver.currentLocation?.lat ?? 24.8607,
    lng: driver.currentLocation?.lng ?? 67.0511,
    address: clampStr(driver.currentLocation?.address || 'Karachi Depot', 200),
    active: true,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'trucks', safeTruckId), {
    id: safeTruckId,
    truckNumber: clampStr(truck.truckNumber, 40),
    label: clampStr(truck.label, 120),
    capacityTons: Math.min(50, Math.max(0.5, truck.capacityTons)),
    driverId: safeUid,
    activeTripId: null,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}`);
  }
}

export async function persistSettingsUpdate(settings: SystemSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'global'), {
      requireAdminVerification: settings.requireAdminVerification,
      truckComingTemplate: clampStr(settings.truckComingTemplate, 300),
      tripCancelledTemplate: clampStr(settings.tripCancelledTemplate, 300),
      weatherProviderLabel: clampStr(settings.weatherProviderLabel, 120),
      citySupportPhone: clampStr(settings.citySupportPhone, 40),
      pushBatchSize: Math.min(500, Math.max(1, settings.pushBatchSize)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/global');
  }
}

export async function persistCleanupService(
  service: CleanupService,
  isNew: boolean
): Promise<void> {
  const id = assertSafeId(service.id);
  const payload: Record<string, unknown> = {
    id,
    userName: clampStr(service.userName, 100),
    timing: clampStr(service.timing, 80),
    areaId: assertSafeId(service.areaId),
    locationDirection: clampStr(service.locationDirection, 300),
    headName: clampStr(service.headName, 100),
    mopperCount: Math.min(50, Math.max(1, Math.round(service.mopperCount))),
    mopperNames: clampStr(service.mopperNames, 800),
    status: service.status,
    updatedAt: serverTimestamp(),
  };
  if (isNew) {
    payload.createdAt = serverTimestamp();
    try {
      await setDoc(doc(db, 'cleanupServices', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `cleanupServices/${id}`);
    }
  } else {
    try {
      await updateDoc(doc(db, 'cleanupServices', id), {
        userName: payload.userName,
        timing: payload.timing,
        areaId: payload.areaId,
        locationDirection: payload.locationDirection,
        headName: payload.headName,
        mopperCount: payload.mopperCount,
        mopperNames: payload.mopperNames,
        status: payload.status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `cleanupServices/${id}`);
    }
  }
}

export async function deleteCleanupServiceInFirestore(serviceId: string): Promise<void> {
  const id = assertSafeId(serviceId);
  try {
    await deleteDoc(doc(db, 'cleanupServices', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `cleanupServices/${id}`);
  }
}
