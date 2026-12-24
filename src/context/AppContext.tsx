import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { collection, limit, onSnapshot, query, serverTimestamp, Timestamp, where } from 'firebase/firestore';
import { DEFAULT_HEAT_INFO, DEFAULT_SETTINGS, KARACHI_AREA_PRESETS } from '../data/constants';
import {
  AppNotification,
  Area,
  CleanupRecord,
  CleanupService,
  CleanupServiceStatus,
  GarbageReport,
  GeoPoint,
  HeatInfo,
  LocationType,
  ReportCategory,
  ReportStatus,
  Role,
  SafetyLocation,
  SystemSettings,
  Trip,
  Truck,
  User,
} from '../types';
import { findNearestDriver } from '../lib/geo';
import { auth, db, getSecondaryAuth, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  addKarachiReferenceAreasToFirestore,
  deleteCleanupServiceInFirestore,
  deleteLocationInFirestore,
  ensureFirebaseUserProfile,
  loadFirestoreSnapshotForUser,
  loadPublicAreasAndLocations,
  persistArea,
  persistCleanup,
  persistCleanupApprove,
  persistCleanupService,
  persistDriverTruckTripUpdate,
  persistLocation,
  persistMarkAllNotificationsRead,
  persistNewAdminRecord,
  persistNewDriverRecord,
  persistNotification,
  persistNotificationRead,
  persistProfileUpdate,
  persistReportEvent,
  persistReportToFirestore,
  persistReportUpdate,
  persistSettingsUpdate,
  persistTrip,
  persistTruck,
  persistUserAdminUpdate,
} from '../lib/firebaseSync';

interface ToastMessage {
  id: string;
  title: string;
  kind: 'success' | 'info' | 'error';
}

interface AppState {
  currentUserId: string | null;
  users: User[];
  areas: Area[];
  trucks: Truck[];
  trips: Trip[];
  reports: GarbageReport[];
  cleanups: CleanupRecord[];
  cleanupServices: CleanupService[];
  locations: SafetyLocation[];
  notifications: AppNotification[];
  settings: SystemSettings;
}

const EMPTY_STATE: AppState = {
  currentUserId: null,
  users: [],
  areas: [],
  trucks: [],
  trips: [],
  reports: [],
  cleanups: [],
  cleanupServices: [],
  locations: [],
  notifications: [],
  settings: DEFAULT_SETTINGS,
};

interface AppContextValue {
  currentUser: User | null;
  users: User[];
  areas: Area[];
  trucks: Truck[];
  trips: Trip[];
  reports: GarbageReport[];
  cleanups: CleanupRecord[];
  cleanupServices: CleanupService[];
  locations: SafetyLocation[];
  notifications: AppNotification[];
  heatInfo: HeatInfo;
  settings: SystemSettings;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (title: string, kind?: ToastMessage['kind']) => void;
  getAreaName: (areaId: string) => string;
  getUserById: (uid?: string | null) => User | undefined;

  // Firebase Auth & Sync
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  cloudSynced: boolean;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string; user?: User }>;
  loginWithEmail: (
    email: string,
    password: string,
    requiredRole?: Role
  ) => Promise<{ ok: boolean; error?: string; user?: User }>;
  registerWithEmail: (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    areaId: string;
  }) => Promise<{ ok: boolean; error?: string; user?: User; needsVerification?: boolean }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  updateOwnProfile: (
    patch: Partial<Pick<User, 'name' | 'phone' | 'areaId' | 'photoURL' | 'alertsEnabled'>>
  ) => void;

  // Reports & Cleanups
  createReport: (payload: {
    title: string;
    description: string;
    category: ReportCategory;
    imageURL: string;
    location: GeoPoint;
    areaId: string;
  }) => GarbageReport | null;
  collectorClaimReport: (reportId: string) => { ok: boolean; error?: string };
  collectorMarkCollected: (reportId: string, note?: string) => void;
  reassignNearestDriver: (reportId: string) => void;
  claimReport: (reportId: string) => { ok: boolean; error?: string };
  startTaskWork: (reportId: string) => void;
  completeTask: (payload: {
    reportId: string;
    afterImageURL: string;
    completionNote: string;
  }) => { ok: boolean; error?: string };
  adminUpdateReportStatus: (reportId: string, status: ReportStatus, note: string) => void;
  approveCleanup: (reportId: string) => void;

  // Trips & Truck Alerts
  startTrip: (areaId: string) => { ok: boolean; error?: string; notifiedCount?: number };
  departToStop: (payload: {
    driverId: string;
    areaId: string;
    stopTitle: string;
    lat?: number;
    lng?: number;
  }) => { ok: boolean; notifiedCount: number };
  completeTrip: (tripId: string) => void;
  cancelTrip: (tripId: string) => { ok: boolean; notifiedCount?: number };

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Admin Management
  addArea: (name: string, district: string, lat: number, lng: number) => void;
  addPresetAreas: () => Promise<void>;
  updateArea: (id: string, patch: Partial<Omit<Area, 'id'>>) => void;
  addTruck: (truckNumber: string, label: string, capacityTons: number, driverId: string | null) => void;
  updateTruck: (id: string, patch: Partial<Omit<Truck, 'id'>>) => void;
  createDriverAccount: (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    areaId: string;
  }) => Promise<{ ok: boolean; error?: string; truckNumber?: string }>;
  createAdminAccount: (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    areaId: string;
  }) => Promise<{ ok: boolean; error?: string; email?: string }>;
  updateUserAdmin: (
    uid: string,
    patch: Partial<Pick<User, 'role' | 'accountStatus' | 'areaId'>>
  ) => void;
  addLocation: (payload: {
    name: string;
    type: LocationType;
    description: string;
    hours: string;
    areaId: string;
    location: GeoPoint;
  }) => void;
  updateLocation: (id: string, patch: Partial<Omit<SafetyLocation, 'id'>>) => void;
  deleteLocation: (id: string) => void;
  updateSettings: (patch: Partial<SystemSettings>) => void;
  addCleanupService: (payload: {
    userName: string;
    timing: string;
    areaId: string;
    locationDirection: string;
    headName: string;
    mopperCount: number;
    mopperNames: string;
    status?: CleanupServiceStatus;
  }) => { ok: boolean; error?: string };
  updateCleanupService: (
    id: string,
    patch: Partial<Omit<CleanupService, 'id' | 'createdAt' | 'updatedAt'>>
  ) => void;
  deleteCleanupService: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);

  // Remove any legacy localStorage dummy snapshot on boot
  useEffect(() => {
    try {
      localStorage.removeItem('saaf_karachi_frontend_state_v4');
    } catch {
      // ignore storage access issues
    }
  }, []);

  const notify = (title: string, kind: ToastMessage['kind'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const refreshFromFirestore = async (profile: User) => {
    const snap = await loadFirestoreSnapshotForUser(profile);
    setState({
      currentUserId: profile.uid,
      users: snap.users,
      areas: snap.areas,
      locations: snap.locations,
      trucks: snap.trucks,
      trips: snap.trips,
      reports: snap.reports,
      cleanups: snap.cleanups,
      cleanupServices: snap.cleanupServices,
      notifications: snap.notifications,
      settings: snap.settings,
    });
    setCloudSynced(true);
  };

  // Auth Readiness Gate & Live Firebase Hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setCloudSynced(false);
        try {
          const pub = await loadPublicAreasAndLocations();
          setState({
            ...EMPTY_STATE,
            areas: pub.areas,
            locations: pub.locations,
          });
        } catch {
          setState(EMPTY_STATE);
        } finally {
          setAuthReady(true);
        }
        return;
      }

      try {
        const pendingOverrides = consumePendingProfile(fbUser.email);
        const profile = await ensureFirebaseUserProfile(fbUser, pendingOverrides);
        await refreshFromFirestore(profile);
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to load Firebase data.';
        console.error('Firebase hydration failed:', msg);
        notify('Could not load data from Firebase. Please check permissions or network.', 'error');
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  // Bounded live listener on signed-in user's notifications
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!authReady || !uid || !cloudSynced) return;
    const notifQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(30)
    );
    const unsubscribe = onSnapshot(
      notifQuery,
      (snapshot) => {
        const items: AppNotification[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            const ts = data.createdAt;
            return {
              id: d.id,
              userId: String(data.userId),
              tripId: String(data.tripId),
              reportId: data.reportId ? String(data.reportId) : undefined,
              areaId: data.areaId ? String(data.areaId) : undefined,
              type: data.type,
              message: String(data.message),
              read: Boolean(data.read),
              createdAt:
                ts instanceof Timestamp ? ts.toDate().toISOString() : new Date().toISOString(),
            } as AppNotification;
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setState((prev) => ({ ...prev, notifications: items }));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      }
    );
    return unsubscribe;
  }, [authReady, firebaseUser?.uid, cloudSynced]);

  const requireSignedIn = (): User | null => {
    const user = state.users.find((u) => u.uid === state.currentUserId) ?? null;
    if (!firebaseUser || !user) {
      notify('Please sign in with Google first to save data in Firebase.', 'error');
      return null;
    }
    return user;
  };

  const currentUser = useMemo(
    () => state.users.find((u) => u.uid === state.currentUserId) ?? null,
    [state.users, state.currentUserId]
  );

  const getAreaName = (areaId: string) =>
    state.areas.find((a) => a.id === areaId)?.name ??
    KARACHI_AREA_PRESETS.find((a) => a.id === areaId)?.name ??
    'Karachi';

  const getUserById = (uid?: string | null) =>
    uid ? state.users.find((u) => u.uid === uid) : undefined;

  const signInWithGoogle = async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureFirebaseUserProfile(cred.user);
      await refreshFromFirestore(profile);
      notify(`Signed in with Google as ${profile.name}`);
      return { ok: true, user: profile };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Google sign-in could not be completed.';
      notify(message, 'error');
      return { ok: false, error: message };
    }
  };

  const formatFirebaseAuthError = (error: unknown, fallback: string): string => {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method, or use Continue with Google.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters long.';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.';
    }
    return error instanceof Error ? error.message : fallback;
  };

  const PENDING_PROFILE_PREFIX = 'saaf_pending_profile_';

  const savePendingProfile = (
    email: string,
    overrides: { name: string; phone: string; areaId: string }
  ) => {
    try {
      const key = `${PENDING_PROFILE_PREFIX}${email.trim().toLowerCase()}`;
      localStorage.setItem(key, JSON.stringify(overrides));
    } catch {
      // ignore storage errors
    }
  };

  const consumePendingProfile = (
    email?: string | null
  ): { name?: string; phone?: string; areaId?: string } | undefined => {
    if (!email) return undefined;
    try {
      const key = `${PENDING_PROFILE_PREFIX}${email.trim().toLowerCase()}`;
      const raw = localStorage.getItem(key);
      if (!raw) return undefined;
      localStorage.removeItem(key);
      const parsed = JSON.parse(raw) as { name?: unknown; phone?: unknown; areaId?: unknown };
      return {
        name: typeof parsed.name === 'string' ? parsed.name : undefined,
        phone: typeof parsed.phone === 'string' ? parsed.phone : undefined,
        areaId: typeof parsed.areaId === 'string' ? parsed.areaId : undefined,
      };
    } catch {
      return undefined;
    }
  };

  const loginWithEmail = async (email: string, password: string, requiredRole?: Role) => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await cred.user.reload().catch(() => {});
      if (requiredRole === 'ADMIN' && !cred.user.emailVerified) {
        await sendEmailVerification(cred.user).catch(() => {});
        await signOut(auth);
        return {
          ok: false,
          error:
            'Admin accounts require a verified email address. Please verify the link sent to your inbox or use Continue with Google.',
        };
      }
      const pendingOverrides = consumePendingProfile(cred.user.email);
      const profile = await ensureFirebaseUserProfile(cred.user, pendingOverrides);
      if (profile.role === 'ADMIN' && !cred.user.emailVerified) {
        await sendEmailVerification(cred.user).catch(() => {});
        await signOut(auth);
        return {
          ok: false,
          error:
            'Admin accounts require a verified email address. Please verify the link sent to your inbox or use Continue with Google.',
        };
      }
      if (profile.accountStatus === 'DISABLED') {
        await signOut(auth);
        return { ok: false, error: 'This account has been disabled by an administrator.' };
      }
      if (requiredRole && profile.role !== requiredRole) {
        await signOut(auth);
        const label =
          requiredRole === 'DRIVER'
            ? 'Garbage Collector'
            : requiredRole.charAt(0) + requiredRole.slice(1).toLowerCase();
        return {
          ok: false,
          error: `This account is not registered as a ${label}. Please select the matching role tab.`,
        };
      }
      await refreshFromFirestore(profile);
      notify(`Signed in as ${profile.name}`);
      return { ok: true, user: profile };
    } catch (error) {
      return { ok: false, error: formatFirebaseAuthError(error, 'Unable to sign in.') };
    }
  };

  const registerWithEmail = async (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    areaId: string;
  }) => {
    try {
      const cleanName = payload.name.trim();
      const cleanPhone = payload.phone.trim();
      const cleanEmail = payload.email.trim();
      savePendingProfile(cleanEmail, {
        name: cleanName,
        phone: cleanPhone,
        areaId: payload.areaId,
      });
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, payload.password);
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      void sendEmailVerification(cred.user).catch(() => {});
      const profile = await ensureFirebaseUserProfile(cred.user, {
        name: cleanName,
        phone: cleanPhone,
        areaId: payload.areaId,
      });
      consumePendingProfile(cleanEmail);
      await refreshFromFirestore(profile);
      notify(`Welcome, ${profile.name}! Your account is saved in Firebase.`);
      return { ok: true, user: profile };
    } catch (error) {
      consumePendingProfile(payload.email);
      return { ok: false, error: formatFirebaseAuthError(error, 'Registration failed.') };
    }
  };

  const sendPasswordReset = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { ok: true };
    } catch (error) {
      return { ok: false, error: formatFirebaseAuthError(error, 'Could not send reset email.') };
    }
  };

  const logout = () => {
    if (auth.currentUser) {
      void signOut(auth);
    }
    setCloudSynced(false);
    setState(EMPTY_STATE);
    notify('Signed out', 'info');
  };

  const updateOwnProfile = (
    patch: Partial<Pick<User, 'name' | 'phone' | 'areaId' | 'photoURL' | 'alertsEnabled'>>
  ) => {
    const user = requireSignedIn();
    if (!user) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.uid === user.uid ? { ...u, ...patch } : u)),
    }));
    void persistProfileUpdate(user.uid, patch)
      .then(() => notify('Profile saved to Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Profile save failed.', 'error'));
  };

  const createReport = (payload: {
    title: string;
    description: string;
    category: ReportCategory;
    imageURL: string;
    location: GeoPoint;
    areaId: string;
  }) => {
    const actor = requireSignedIn();
    if (!actor) return null;
    const now = new Date().toISOString();
    const nearest = findNearestDriver(payload.location, state.users);
    const assignedTruck = nearest
      ? state.trucks.find((t) => t.driverId === nearest.driver.uid)
      : undefined;

    const reportId = `rep-${Date.now()}`;
    const timeline = [
      {
        status: 'PENDING' as ReportStatus,
        label: 'Report submitted',
        note: `Submitted in ${getAreaName(payload.areaId)} with photo and map coordinates.`,
        actorName: actor.name,
        timestamp: now,
      },
    ];
    if (nearest) {
      timeline.push({
        status: 'PENDING',
        label: 'Nearest garbage collector notified',
        note: `Alerted ${nearest.driver.name}${
          assignedTruck ? ` (${assignedTruck.truckNumber})` : ''
        }, ${nearest.km.toFixed(2)} km away. Waiting for collector to claim.`,
        actorName: 'Saaf Karachi Dispatch',
        timestamp: now,
      });
    }

    const report: GarbageReport = {
      id: reportId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      category: payload.category,
      imageURL: payload.imageURL,
      location: payload.location,
      areaId: payload.areaId || 'area-gulshan',
      status: 'PENDING',
      reportedBy: actor.uid,
      assignedDriverId: nearest?.driver.uid,
      distanceKm: nearest?.km,
      createdAt: now,
      updatedAt: now,
      timeline,
    };

    const driverDirectAlert: AppNotification | null = nearest
      ? {
          id: `not-drv-${Date.now()}`,
          userId: nearest.driver.uid,
          tripId: `direct-${reportId}`,
          reportId,
          areaId: report.areaId,
          type: 'REPORT_ASSIGNED',
          message: `New citizen dump report ready to claim: ${report.title} (${nearest.km.toFixed(2)} km away in ${getAreaName(report.areaId)}).`,
          read: false,
          createdAt: now,
        }
      : null;

    setState((prev) => ({
      ...prev,
      reports: [report, ...prev.reports],
      notifications: driverDirectAlert
        ? [driverDirectAlert, ...prev.notifications]
        : prev.notifications,
    }));

    void persistReportToFirestore(report, actor.uid, actor.name)
      .then(async () => {
        if (driverDirectAlert) {
          await persistNotification(driverDirectAlert, actor.uid);
        }
        notify(
          nearest
            ? `Report saved as Pending — ${nearest.driver.name} notified (${nearest.km.toFixed(2)} km)`
            : 'Garbage report saved as Pending in Firebase'
        );
      })
      .catch((err) => {
        notify(err instanceof Error ? err.message : 'Failed to save report in Firebase.', 'error');
      });

    return report;
  };

  const collectorClaimReport = (reportId: string) => {
    const actor = requireSignedIn();
    if (!actor) return { ok: false, error: 'Please sign in first.' };
    if (actor.role !== 'DRIVER') {
      return { ok: false, error: 'Only a Garbage Collector can claim dump reports.' };
    }
    const target = state.reports.find((r) => r.id === reportId);
    if (!target) return { ok: false, error: 'Report not found.' };
    if (target.status !== 'PENDING') {
      return { ok: false, error: 'Only pending reports can be claimed.' };
    }
    const now = new Date().toISOString();
    const note = `${actor.name} claimed this dump report for collection.`;
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: 'CLAIMED',
              assignedDriverId: actor.uid,
              updatedAt: now,
              timeline: [
                ...r.timeline,
                {
                  status: 'CLAIMED',
                  label: 'Claimed by garbage collector',
                  note,
                  actorName: actor.name,
                  timestamp: now,
                },
              ],
            }
          : r
      ),
    }));
    void persistReportUpdate(reportId, {
      status: 'CLAIMED',
      assignedDriverId: actor.uid,
    })
      .then(() =>
        persistReportEvent(reportId, 'CLAIMED', 'Claimed by garbage collector', note, actor.uid, actor.name)
      )
      .then(() => notify('Report claimed and added to your route'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Claim failed.', 'error'));
    return { ok: true };
  };

  const collectorMarkCollected = (reportId: string, note?: string) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const now = new Date().toISOString();
    const text =
      note?.trim() || `${actor.name} visited the pinned location and completed waste collection.`;

    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: 'COMPLETED',
              collectedAt: now,
              updatedAt: now,
              timeline: [
                ...r.timeline,
                {
                  status: 'COMPLETED',
                  label: 'Garbage collected by truck',
                  note: text,
                  actorName: actor.name,
                  timestamp: now,
                },
              ],
            }
          : r
      ),
    }));

    void persistReportUpdate(reportId, {
      status: 'COMPLETED',
      collectedAt: serverTimestamp(),
    })
      .then(() =>
        persistReportEvent(reportId, 'COMPLETED', 'Garbage collected by truck', text, actor.uid, actor.name)
      )
      .then(() => notify('Pickup marked collected in Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Update failed.', 'error'));
  };

  const reassignNearestDriver = (reportId: string) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const report = state.reports.find((r) => r.id === reportId);
    if (!report) return;
    const nearest = findNearestDriver(report.location, state.users);
    if (!nearest) {
      notify('No active garbage collector available yet.', 'error');
      return;
    }
    const truck = state.trucks.find((t) => t.driverId === nearest.driver.uid);
    const now = new Date().toISOString();
    const nextStatus: ReportStatus = report.status;
    const note = `${nearest.driver.name}${truck ? ` (${truck.truckNumber})` : ''} is ${nearest.km.toFixed(2)} km away.`;

    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              assignedDriverId: nearest.driver.uid,
              distanceKm: nearest.km,
              status: nextStatus,
              updatedAt: now,
              timeline: [
                ...r.timeline,
                {
                  status: 'CLAIMED',
                  label: 'Reassigned to nearest collector',
                  note,
                  actorName: actor.name,
                  timestamp: now,
                },
              ],
            }
          : r
      ),
    }));

    void persistReportUpdate(reportId, {
      assignedDriverId: nearest.driver.uid,
      distanceKm: nearest.km,
      status: nextStatus,
    })
      .then(() =>
        persistReportEvent(reportId, nextStatus, 'Reassigned to nearest collector', note, actor.uid, actor.name)
      )
      .then(() => notify(`Assigned to ${nearest.driver.name} in Firebase`))
      .catch((err) => notify(err instanceof Error ? err.message : 'Reassign failed.', 'error'));
  };

  const claimReport = (reportId: string) => {
    const actor = requireSignedIn();
    if (!actor) return { ok: false, error: 'Sign in with Google first.' };
    if (actor.role !== 'VOLUNTEER') {
      return { ok: false, error: 'Only Volunteer accounts can claim cleanup tasks.' };
    }
    const target = state.reports.find((r) => r.id === reportId);
    if (!target) return { ok: false, error: 'Report not found.' };
    if (target.status !== 'PENDING' || target.claimedBy) {
      return { ok: false, error: 'This task has already been claimed.' };
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: 'CLAIMED',
              claimedBy: actor.uid,
              updatedAt: now,
              timeline: [
                ...r.timeline,
                {
                  status: 'CLAIMED',
                  label: 'Task claimed by volunteer',
                  note: `${actor.name} claimed this cleanup task.`,
                  actorName: actor.name,
                  timestamp: now,
                },
              ],
            }
          : r
      ),
    }));
    void persistReportUpdate(reportId, { status: 'CLAIMED', claimedBy: actor.uid })
      .then(() =>
        persistReportEvent(reportId, 'CLAIMED', 'Task claimed by volunteer', `${actor.name} claimed this task.`, actor.uid, actor.name)
      )
      .then(() => notify('Cleanup task claimed in Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Claim failed.', 'error'));
    return { ok: true };
  };

  const startTaskWork = (reportId: string) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: 'IN_PROGRESS',
              updatedAt: now,
              timeline: [
                ...r.timeline,
                {
                  status: 'IN_PROGRESS',
                  label: 'Cleanup started',
                  note: `${actor.name} marked this cleanup as in progress.`,
                  actorName: actor.name,
                  timestamp: now,
                },
              ],
            }
          : r
      ),
    }));
    void persistReportUpdate(reportId, { status: 'IN_PROGRESS' })
      .then(() =>
        persistReportEvent(reportId, 'IN_PROGRESS', 'Cleanup started', `${actor.name} started cleanup.`, actor.uid, actor.name)
      )
      .then(() => notify('Task status updated in Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Status update failed.', 'error'));
  };

  const completeTask = (payload: {
    reportId: string;
    afterImageURL: string;
    completionNote: string;
  }) => {
    const actor = requireSignedIn();
    if (!actor) return { ok: false, error: 'Please sign in with Google first.' };
    const report = state.reports.find((r) => r.id === payload.reportId);
    if (!report) return { ok: false, error: 'Task not found.' };
    const now = new Date().toISOString();
    const nextStatus: ReportStatus = state.settings.requireAdminVerification
      ? 'PENDING_VERIFICATION'
      : 'COMPLETED';
    const record: CleanupRecord = {
      id: `cln-${Date.now()}`,
      reportId: report.id,
      volunteerId: actor.uid,
      status: state.settings.requireAdminVerification ? 'PENDING_VERIFICATION' : 'COMPLETED',
      beforeImageURL: report.imageURL,
      afterImageURL: payload.afterImageURL,
      completionNote: payload.completionNote.trim(),
      createdAt: now,
      completedAt: now,
    };
    setState((prev) => ({
      ...prev,
      cleanups: [record, ...prev.cleanups.filter((c) => c.reportId !== report.id)],
      reports: prev.reports.map((r) =>
        r.id === report.id ? { ...r, status: nextStatus, updatedAt: now } : r
      ),
    }));
    void persistCleanup(record)
      .then(() => persistReportUpdate(report.id, { status: nextStatus }))
      .then(() =>
        persistReportEvent(
          report.id,
          nextStatus,
          'Cleanup evidence submitted',
          record.completionNote,
          actor.uid,
          actor.name
        )
      )
      .then(() => notify('Cleanup evidence saved to Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Save failed.', 'error'));
    return { ok: true };
  };

  const adminUpdateReportStatus = (reportId: string, status: ReportStatus, note: string) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId ? { ...r, status, updatedAt: now } : r
      ),
    }));
    const patch: Record<string, unknown> = { status };
    if (status === 'PENDING') patch.claimedBy = null;
    void persistReportUpdate(reportId, patch)
      .then(() =>
        persistReportEvent(
          reportId,
          status,
          `Status updated to ${status.replace('_', ' ').toLowerCase()}`,
          note.trim() || 'Updated by administrator.',
          actor.uid,
          actor.name
        )
      )
      .then(() => notify('Report status saved to Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Status update failed.', 'error'));
  };

  const approveCleanup = (reportId: string) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const cleanup = state.cleanups.find((c) => c.reportId === reportId);
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      cleanups: prev.cleanups.map((c) =>
        c.reportId === reportId ? { ...c, status: 'APPROVED', completedAt: now } : c
      ),
      reports: prev.reports.map((r) =>
        r.id === reportId ? { ...r, status: 'COMPLETED', updatedAt: now } : r
      ),
    }));
    void (async () => {
      if (cleanup) await persistCleanupApprove(cleanup.id);
      await persistReportUpdate(reportId, { status: 'COMPLETED' });
      await persistReportEvent(
        reportId,
        'COMPLETED',
        'Cleanup verified by admin',
        'Before/after evidence approved.',
        actor.uid,
        actor.name
      );
      notify('Cleanup approved in Firebase');
    })().catch((err) => notify(err instanceof Error ? err.message : 'Approval failed.', 'error'));
  };

  const startTrip = (areaId: string) => {
    const actor = requireSignedIn();
    if (!actor || actor.role !== 'DRIVER') {
      return { ok: false, error: 'Only an assigned Garbage Collector can start a trip.' };
    }
    const truck = state.trucks.find((t) => t.driverId === actor.uid && t.active);
    if (!truck) return { ok: false, error: 'No active truck is assigned to your account.' };
    if (truck.activeTripId) return { ok: false, error: 'This truck already has an active trip.' };

    const targetCitizens = state.users.filter(
      (u) => u.role === 'CITIZEN' && u.accountStatus === 'ACTIVE' && u.areaId === areaId
    );
    const now = new Date().toISOString();
    const tripId = `trip-${Date.now()}`;
    const newTrip: Trip = {
      id: tripId,
      truckId: truck.id,
      truckNumber: truck.truckNumber,
      driverId: actor.uid,
      areaId,
      status: 'STARTED',
      notifiedCount: targetCitizens.length,
      startedAt: now,
    };
    const areaName = getAreaName(areaId);
    const alertText = state.settings.truckComingTemplate
      .replace('{truckNumber}', truck.truckNumber)
      .replace('{area}', areaName);
    const newAlerts: AppNotification[] = targetCitizens.map((citizen) => ({
      id: `not-${Date.now()}-${citizen.uid}`,
      userId: citizen.uid,
      tripId,
      areaId,
      type: 'TRUCK_COMING',
      message: alertText,
      read: false,
      createdAt: now,
    }));

    setState((prev) => ({
      ...prev,
      trips: [newTrip, ...prev.trips],
      trucks: prev.trucks.map((t) => (t.id === truck.id ? { ...t, activeTripId: tripId } : t)),
      notifications: [...newAlerts, ...prev.notifications],
    }));

    void (async () => {
      await persistTrip(newTrip, true);
      await persistDriverTruckTripUpdate(truck.id, tripId);
      for (const alert of newAlerts) {
        await persistNotification(alert, actor.uid);
      }
      notify(`Trip started & saved in Firebase — ${newAlerts.length} citizen(s) notified`);
    })().catch((err) => notify(err instanceof Error ? err.message : 'Trip failed.', 'error'));

    return { ok: true, notifiedCount: targetCitizens.length };
  };

  const departToStop = (payload: {
    driverId: string;
    areaId: string;
    stopTitle: string;
    lat?: number;
    lng?: number;
  }) => {
    const actor = requireSignedIn();
    if (!actor) return { ok: false, notifiedCount: 0 };
    const driver = state.users.find((u) => u.uid === payload.driverId) ?? actor;
    const truck = state.trucks.find((t) => t.driverId === payload.driverId && t.active);
    if (!truck) {
      notify('No active truck assigned to this collector.', 'error');
      return { ok: false, notifiedCount: 0 };
    }
    const areaName = getAreaName(payload.areaId);
    const targetCitizens = state.users.filter(
      (u) => u.role === 'CITIZEN' && u.accountStatus === 'ACTIVE' && u.areaId === payload.areaId
    );
    const now = new Date().toISOString();
    const isNewTrip = !truck.activeTripId;
    const tripId = truck.activeTripId ?? `trip-${Date.now()}`;
    const alertMessage = `Garbage truck ${truck.truckNumber} (${driver.name}) is now heading to ${areaName} — ${payload.stopTitle}. Please keep your garbage ready.`;
    const newAlerts: AppNotification[] = targetCitizens.map((citizen) => ({
      id: `not-dep-${Date.now()}-${citizen.uid}`,
      userId: citizen.uid,
      tripId,
      areaId: payload.areaId,
      type: 'TRUCK_COMING',
      message: alertMessage,
      read: false,
      createdAt: now,
    }));

    const existingTrip = state.trips.find((t) => t.id === tripId);
    const nextTrip: Trip = existingTrip
      ? {
          ...existingTrip,
          areaId: payload.areaId,
          targetTitle: payload.stopTitle,
          status: 'STARTED',
          notifiedCount: existingTrip.notifiedCount + targetCitizens.length,
        }
      : {
          id: tripId,
          truckId: truck.id,
          truckNumber: truck.truckNumber,
          driverId: driver.uid,
          areaId: payload.areaId,
          targetTitle: payload.stopTitle,
          status: 'STARTED',
          notifiedCount: targetCitizens.length,
          startedAt: now,
        };

    setState((prev) => ({
      ...prev,
      trips: existingTrip
        ? prev.trips.map((t) => (t.id === tripId ? nextTrip : t))
        : [nextTrip, ...prev.trips],
      trucks: prev.trucks.map((t) => (t.id === truck.id ? { ...t, activeTripId: tripId } : t)),
      notifications: [...newAlerts, ...prev.notifications],
    }));

    void (async () => {
      await persistTrip(nextTrip, isNewTrip);
      if (isNewTrip) await persistDriverTruckTripUpdate(truck.id, tripId);
      for (const alert of newAlerts) {
        await persistNotification(alert, actor.uid);
      }
      notify(`Departed for ${payload.stopTitle} — saved in Firebase`);
    })().catch((err) => notify(err instanceof Error ? err.message : 'Dispatch failed.', 'error'));

    return { ok: true, notifiedCount: targetCitizens.length };
  };

  const completeTrip = (tripId: string) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const trip = state.trips.find((t) => t.id === tripId);
    if (!trip) return;
    const now = new Date().toISOString();
    const updated: Trip = { ...trip, status: 'COMPLETED', endedAt: now };
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === tripId ? updated : t)),
      trucks: prev.trucks.map((t) => (t.id === trip.truckId ? { ...t, activeTripId: null } : t)),
    }));
    void (async () => {
      await persistTrip(updated, false);
      await persistDriverTruckTripUpdate(trip.truckId, null);
      notify(`Trip completed for ${trip.truckNumber}`);
    })().catch((err) => notify(err instanceof Error ? err.message : 'Update failed.', 'error'));
  };

  const cancelTrip = (tripId: string) => {
    const actor = requireSignedIn();
    if (!actor) return { ok: false };
    const trip = state.trips.find((t) => t.id === tripId);
    if (!trip) return { ok: false };
    const areaName = getAreaName(trip.areaId);
    const targetCitizens = state.users.filter(
      (u) => u.role === 'CITIZEN' && u.accountStatus === 'ACTIVE' && u.areaId === trip.areaId
    );
    const now = new Date().toISOString();
    const cancelText = state.settings.tripCancelledTemplate
      .replace('{truckNumber}', trip.truckNumber)
      .replace('{area}', areaName);
    const cancelAlerts: AppNotification[] = targetCitizens.map((citizen) => ({
      id: `not-cancel-${Date.now()}-${citizen.uid}`,
      userId: citizen.uid,
      tripId,
      areaId: trip.areaId,
      type: 'TRIP_CANCELLED',
      message: cancelText,
      read: false,
      createdAt: now,
    }));
    const updated: Trip = { ...trip, status: 'CANCELLED', endedAt: now };
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === tripId ? updated : t)),
      trucks: prev.trucks.map((t) => (t.id === trip.truckId ? { ...t, activeTripId: null } : t)),
      notifications: [...cancelAlerts, ...prev.notifications],
    }));
    void (async () => {
      await persistTrip(updated, false);
      await persistDriverTruckTripUpdate(trip.truckId, null);
      for (const alert of cancelAlerts) {
        await persistNotification(alert, actor.uid);
      }
      notify('Trip cancelled in Firebase', 'info');
    })().catch((err) => notify(err instanceof Error ? err.message : 'Cancel failed.', 'error'));
    return { ok: true, notifiedCount: targetCitizens.length };
  };

  const markNotificationRead = (id: string) => {
    const actor = requireSignedIn();
    if (!actor) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    void persistNotificationRead(id, true).catch(() => {});
  };

  const markAllNotificationsRead = () => {
    const actor = requireSignedIn();
    if (!actor) return;
    const unreadIds = state.notifications
      .filter((n) => n.userId === actor.uid && !n.read)
      .map((n) => n.id);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === actor.uid ? { ...n, read: true } : n
      ),
    }));
    void persistMarkAllNotificationsRead(unreadIds)
      .then(() => notify('All notifications marked read'))
      .catch(() => {});
  };

  const addArea = (name: string, district: string, lat: number, lng: number) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const area: Area = {
      id: `area-${Date.now()}`,
      name: name.trim(),
      district: district.trim(),
      center: { lat, lng },
      active: true,
    };
    setState((prev) => ({ ...prev, areas: [...prev.areas, area] }));
    void persistArea(area, true)
      .then(() => notify(`Area "${area.name}" saved to Firebase`))
      .catch((err) => notify(err instanceof Error ? err.message : 'Area save failed.', 'error'));
  };

  const addPresetAreas = async () => {
    const actor = requireSignedIn();
    if (!actor) return;
    try {
      const added = await addKarachiReferenceAreasToFirestore();
      setState((prev) => ({ ...prev, areas: added }));
      notify(`Saved ${added.length} Karachi areas to Firebase`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save Karachi areas.', 'error');
    }
  };

  const updateArea = (id: string, patch: Partial<Omit<Area, 'id'>>) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const current = state.areas.find((a) => a.id === id);
    if (!current) return;
    const next = { ...current, ...patch };
    setState((prev) => ({
      ...prev,
      areas: prev.areas.map((a) => (a.id === id ? next : a)),
    }));
    void persistArea(next, false)
      .then(() => notify('Area updated in Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Area update failed.', 'error'));
  };

  const addTruck = (
    truckNumber: string,
    label: string,
    capacityTons: number,
    driverId: string | null
  ) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const truck: Truck = {
      id: `truck-${Date.now()}`,
      truckNumber: truckNumber.trim().toUpperCase(),
      label: label.trim(),
      capacityTons,
      driverId,
      activeTripId: null,
      active: true,
    };
    setState((prev) => ({ ...prev, trucks: [truck, ...prev.trucks] }));
    void persistTruck(truck, true)
      .then(() => notify(`Truck ${truck.truckNumber} saved to Firebase`))
      .catch((err) => notify(err instanceof Error ? err.message : 'Truck save failed.', 'error'));
  };

  const updateTruck = (id: string, patch: Partial<Omit<Truck, 'id'>>) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const current = state.trucks.find((t) => t.id === id);
    if (!current) return;
    const next = { ...current, ...patch };
    setState((prev) => ({
      ...prev,
      trucks: prev.trucks.map((t) => (t.id === id ? next : t)),
    }));
    void persistTruck(next, false)
      .then(() => notify('Truck updated in Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Truck update failed.', 'error'));
  };

  const createDriverAccount = async (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    areaId: string;
  }) => {
    const actor = requireSignedIn();
    if (!actor || actor.role !== 'ADMIN') {
      return { ok: false, error: 'Only an Admin can create Garbage Collector accounts.' };
    }
    const normalized = payload.email.trim().toLowerCase();
    const cleanName = payload.name.trim();
    const cleanPhone = payload.phone.trim();
    if (cleanName.length < 2) {
      return { ok: false, error: 'Please enter the collector full name.' };
    }
    if (payload.password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }
    if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'A user with this email already exists.' };
    }
    const areaRef =
      state.areas.find((a) => a.id === payload.areaId) ??
      KARACHI_AREA_PRESETS.find((a) => a.id === payload.areaId) ??
      KARACHI_AREA_PRESETS[0];

    const secondaryAuth = getSecondaryAuth();
    try {
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        normalized,
        payload.password
      );
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      void sendEmailVerification(cred.user).catch(() => {});
      const realUid = cred.user.uid;
      await signOut(secondaryAuth).catch(() => {});

      const truckNumber = `KHI-TRK-${Math.floor(30 + Math.random() * 65)}`;
      const driver: User = {
        uid: realUid,
        name: cleanName,
        email: normalized,
        phone: cleanPhone,
        role: 'DRIVER',
        areaId: areaRef.id,
        createdByAdmin: true,
        currentLocation: {
          lat: areaRef.center.lat,
          lng: areaRef.center.lng,
          address: `${areaRef.name} Depot`,
        },
        alertsEnabled: true,
        pushSupported: true,
        createdAt: new Date().toISOString(),
        accountStatus: 'ACTIVE',
      };
      const newTruck: Truck = {
        id: `truck-${Date.now()}`,
        truckNumber,
        label: `${areaRef.name} Collector Unit`,
        capacityTons: 5,
        driverId: realUid,
        activeTripId: null,
        active: true,
      };
      await persistNewDriverRecord(driver, newTruck);
      setState((prev) => ({
        ...prev,
        users: [driver, ...prev.users.filter((u) => u.uid !== realUid)],
        trucks: [newTruck, ...prev.trucks],
      }));
      notify(`Collector ${driver.name} (${truckNumber}) created & ready to log in`);
      return { ok: true, truckNumber };
    } catch (error) {
      await signOut(secondaryAuth).catch(() => {});
      return {
        ok: false,
        error: formatFirebaseAuthError(error, 'Could not create Collector account.'),
      };
    }
  };

  const createAdminAccount = async (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    areaId: string;
  }) => {
    const actor = requireSignedIn();
    if (!actor || actor.role !== 'ADMIN') {
      return { ok: false, error: 'Only an authenticated Admin can create Admin accounts.' };
    }
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanName = payload.name.trim();
    const cleanPhone = payload.phone.trim();
    if (cleanName.length < 2) {
      return { ok: false, error: 'Please enter the admin full name.' };
    }
    if (payload.password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }
    if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const secondaryAuth = getSecondaryAuth();
    try {
      const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, payload.password);
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      await sendEmailVerification(cred.user).catch(() => {});
      const newAdmin: User = {
        uid: cred.user.uid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'ADMIN',
        areaId: payload.areaId || state.areas[0]?.id || 'area-gulshan',
        createdByAdmin: true,
        alertsEnabled: true,
        pushSupported: true,
        createdAt: new Date().toISOString(),
        accountStatus: 'ACTIVE',
      };
      await signOut(secondaryAuth).catch(() => {});
      await persistNewAdminRecord(newAdmin);
      setState((prev) => ({
        ...prev,
        users: [newAdmin, ...prev.users.filter((u) => u.uid !== newAdmin.uid)],
      }));
      notify(`Admin account created for ${cleanEmail}`);
      return { ok: true, email: cleanEmail };
    } catch (error) {
      await signOut(secondaryAuth).catch(() => {});
      return { ok: false, error: formatFirebaseAuthError(error, 'Could not create Admin account.') };
    }
  };

  const updateUserAdmin = (
    uid: string,
    patch: Partial<Pick<User, 'role' | 'accountStatus' | 'areaId'>>
  ) => {
    const actor = requireSignedIn();
    if (!actor || actor.role !== 'ADMIN') return;
    const target = state.users.find((u) => u.uid === uid);
    if (!target) return;
    const truck = state.trucks.find((t) => t.driverId === uid);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.uid === uid ? { ...u, ...patch } : u)),
    }));
    void persistUserAdminUpdate(target, patch, truck?.truckNumber)
      .then(() => notify('User account updated in Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Update failed.', 'error'));
  };

  const addLocation = (payload: {
    name: string;
    type: LocationType;
    description: string;
    hours: string;
    areaId: string;
    location: GeoPoint;
  }) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const next: SafetyLocation = {
      id: `loc-${Date.now()}`,
      ...payload,
      active: true,
    };
    setState((prev) => ({ ...prev, locations: [next, ...prev.locations] }));
    void persistLocation(next, true)
      .then(() => notify(`${payload.type === 'WATER' ? 'Water' : 'Shade'} point saved to Firebase`))
      .catch((err) => notify(err instanceof Error ? err.message : 'Save failed.', 'error'));
  };

  const updateLocation = (id: string, patch: Partial<Omit<SafetyLocation, 'id'>>) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const current = state.locations.find((l) => l.id === id);
    if (!current) return;
    const next = { ...current, ...patch };
    setState((prev) => ({
      ...prev,
      locations: prev.locations.map((l) => (l.id === id ? next : l)),
    }));
    void persistLocation(next, false)
      .then(() => notify('Location updated in Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Update failed.', 'error'));
  };

  const deleteLocation = (id: string) => {
    const actor = requireSignedIn();
    if (!actor) return;
    setState((prev) => ({
      ...prev,
      locations: prev.locations.filter((l) => l.id !== id),
    }));
    void deleteLocationInFirestore(id)
      .then(() => notify('Location deleted from Firebase', 'info'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Delete failed.', 'error'));
  };

  const updateSettings = (patch: Partial<SystemSettings>) => {
    const actor = requireSignedIn();
    if (!actor) return;
    const merged = { ...state.settings, ...patch };
    setState((prev) => ({ ...prev, settings: merged }));
    void persistSettingsUpdate(merged)
      .then(() => notify('System settings saved to Firebase'))
      .catch((err) => notify(err instanceof Error ? err.message : 'Settings save failed.', 'error'));
  };

  const addCleanupService = (payload: {
    userName: string;
    timing: string;
    areaId: string;
    locationDirection: string;
    headName: string;
    mopperCount: number;
    mopperNames: string;
    status?: CleanupServiceStatus;
  }) => {
    const actor = requireSignedIn();
    if (!actor || actor.role !== 'ADMIN') {
      return { ok: false, error: 'Only an Admin can add cleanup services.' };
    }
    const now = new Date().toISOString();
    const service: CleanupService = {
      id: `svc-${Date.now()}`,
      userName: payload.userName.trim(),
      timing: payload.timing.trim(),
      areaId: payload.areaId || state.areas[0]?.id || 'area-gulshan',
      locationDirection: payload.locationDirection.trim(),
      headName: payload.headName.trim(),
      mopperCount: Math.min(50, Math.max(1, Math.round(Number(payload.mopperCount) || 1))),
      mopperNames: payload.mopperNames.trim(),
      status: payload.status || 'SCHEDULED',
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      cleanupServices: [service, ...prev.cleanupServices],
    }));
    void persistCleanupService(service, true)
      .then(() => notify(`Cleanup service "${service.userName}" saved to Firebase`))
      .catch((err) =>
        notify(err instanceof Error ? err.message : 'Could not save cleanup service.', 'error')
      );
    return { ok: true };
  };

  const updateCleanupService = (
    id: string,
    patch: Partial<Omit<CleanupService, 'id' | 'createdAt' | 'updatedAt'>>
  ) => {
    const actor = requireSignedIn();
    if (!actor || actor.role !== 'ADMIN') return;
    const current = state.cleanupServices.find((s) => s.id === id);
    if (!current) return;
    const next: CleanupService = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      cleanupServices: prev.cleanupServices.map((s) => (s.id === id ? next : s)),
    }));
    void persistCleanupService(next, false)
      .then(() => notify('Cleanup service updated in Firebase'))
      .catch((err) =>
        notify(err instanceof Error ? err.message : 'Could not update cleanup service.', 'error')
      );
  };

  const deleteCleanupService = (id: string) => {
    const actor = requireSignedIn();
    if (!actor || actor.role !== 'ADMIN') return;
    setState((prev) => ({
      ...prev,
      cleanupServices: prev.cleanupServices.filter((s) => s.id !== id),
    }));
    void deleteCleanupServiceInFirestore(id)
      .then(() => notify('Cleanup service deleted from Firebase', 'info'))
      .catch((err) =>
        notify(err instanceof Error ? err.message : 'Could not delete cleanup service.', 'error')
      );
  };

  const value: AppContextValue = {
    currentUser,
    users: state.users,
    areas: state.areas,
    trucks: state.trucks,
    trips: state.trips,
    reports: state.reports,
    cleanups: state.cleanups,
    cleanupServices: state.cleanupServices,
    locations: state.locations,
    notifications: state.notifications,
    heatInfo: DEFAULT_HEAT_INFO,
    settings: state.settings,
    toasts,
    dismissToast,
    notify,
    getAreaName,
    getUserById,
    firebaseUser,
    authReady,
    cloudSynced,
    signInWithGoogle,
    loginWithEmail,
    registerWithEmail,
    sendPasswordReset,
    logout,
    updateOwnProfile,
    createReport,
    collectorClaimReport,
    collectorMarkCollected,
    reassignNearestDriver,
    claimReport,
    startTaskWork,
    completeTask,
    adminUpdateReportStatus,
    approveCleanup,
    startTrip,
    departToStop,
    completeTrip,
    cancelTrip,
    markNotificationRead,
    markAllNotificationsRead,
    addArea,
    addPresetAreas,
    updateArea,
    addTruck,
    updateTruck,
    createDriverAccount,
    createAdminAccount,
    updateUserAdmin,
    addLocation,
    updateLocation,
    deleteLocation,
    updateSettings,
    addCleanupService,
    updateCleanupService,
    deleteCleanupService,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
