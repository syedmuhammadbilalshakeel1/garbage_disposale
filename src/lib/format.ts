import { ReportStatus, Role, TripStatus } from '../types';

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-PK', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(iso);
}

export function reportStatusLabel(status: ReportStatus): string {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'CLAIMED':
      return 'Claimed';
    case 'IN_PROGRESS':
      return 'In Progress';
    case 'PENDING_VERIFICATION':
      return 'Awaiting Review';
    case 'COMPLETED':
      return 'Completed';
    case 'INVALID':
      return 'Invalid';
  }
}

export function tripStatusLabel(status: TripStatus): string {
  switch (status) {
    case 'STARTED':
      return 'In Progress';
    case 'COMPLETED':
      return 'Completed';
    case 'CANCELLED':
      return 'Cancelled';
  }
}

export function roleLabel(role: Role): string {
  switch (role) {
    case 'CITIZEN':
      return 'Citizen';
    case 'VOLUNTEER':
      return 'Volunteer';
    case 'DRIVER':
      return 'Garbage Collector';
    case 'ADMIN':
      return 'Admin';
  }
}

export function roleDashboardPath(role: Role): string {
  switch (role) {
    case 'CITIZEN':
      return '/citizen/dashboard';
    case 'VOLUNTEER':
      return '/volunteer/dashboard';
    case 'DRIVER':
      return '/driver/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}
