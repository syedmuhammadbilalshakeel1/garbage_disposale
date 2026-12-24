import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Truck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { ReportStatus, TripStatus } from '../../types';
import { reportStatusLabel, tripStatusLabel } from '../../lib/format';

export const ReportStatusText: React.FC<{ status: ReportStatus }> = ({ status }) => {
  const map: Record<
    ReportStatus,
    { color: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    PENDING: { color: 'text-[#B45309]', Icon: Clock },
    CLAIMED: { color: 'text-[#0369A1]', Icon: UserCheck },
    IN_PROGRESS: { color: 'text-[#0F6A43]', Icon: Truck },
    PENDING_VERIFICATION: { color: 'text-[#7C3AED]', Icon: Eye },
    COMPLETED: { color: 'text-[#15803D]', Icon: CheckCircle2 },
    INVALID: { color: 'text-[#B91C1C]', Icon: AlertTriangle },
  };
  const { color, Icon } = map[status];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {reportStatusLabel(status)}
    </span>
  );
};

export const TripStatusText: React.FC<{ status: TripStatus }> = ({ status }) => {
  const map: Record<
    TripStatus,
    { color: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    STARTED: { color: 'text-[#0F6A43]', Icon: Truck },
    COMPLETED: { color: 'text-[#15803D]', Icon: CheckCircle2 },
    CANCELLED: { color: 'text-[#B91C1C]', Icon: XCircle },
  };
  const { color, Icon } = map[status];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {tripStatusLabel(status)}
    </span>
  );
};
