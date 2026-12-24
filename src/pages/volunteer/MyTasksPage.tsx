import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SafeImage } from '../../components/shared/SafeImage';
import { ReportStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../lib/format';
import { ReportStatus } from '../../types';

const FILTERS: { key: 'ALL' | ReportStatus; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'CLAIMED', label: 'Claimed' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'PENDING_VERIFICATION', label: 'Awaiting Review' },
  { key: 'COMPLETED', label: 'Completed' },
];

export const MyTasksPage: React.FC = () => {
  const { reports, currentUser, getAreaName } = useApp();
  const [filter, setFilter] = useState<'ALL' | ReportStatus>('ALL');

  const myVolunteerId = currentUser?.role === 'VOLUNTEER' ? currentUser.uid : 'user-volunteer-1';

  const tasks = useMemo(() => {
    return reports.filter((r) => {
      if (r.claimedBy !== myVolunteerId) return false;
      if (filter !== 'ALL' && r.status !== filter) return false;
      return true;
    });
  }, [reports, myVolunteerId, filter]);

  return (
    <DashboardLayout
      section="VOLUNTEER"
      title="My Tasks"
      subtitle="Manage tasks you have claimed and submit completion proof once cleaned."
    >
      <div className="mb-5 flex flex-wrap gap-1 rounded-lg bg-[#EAEFE9] p-1 w-fit">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              filter === f.key
                ? 'bg-white text-[#122019] shadow-sm'
                : 'text-[#4E6056] hover:text-[#122019]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#122019]">No tasks in this status yet.</p>
          <Link
            to="/volunteer/tasks"
            className="mt-4 inline-flex rounded-lg bg-[#0F6A43] px-4 py-2 text-xs font-semibold text-white"
          >
            Browse Available Tasks
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[#DDE4DF] bg-white p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4 min-w-0">
                <SafeImage
                  src={task.imageURL}
                  alt={task.title}
                  className="h-20 w-24 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <ReportStatusText status={task.status} />
                    <span className="text-xs text-[#64746B]">
                      · {getAreaName(task.areaId)} · Updated {formatDateTime(task.updatedAt)}
                    </span>
                  </div>
                  <h2 className="mt-1 truncate font-display text-base font-semibold text-[#122019]">
                    {task.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#4E6056]">{task.category}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {(task.status === 'CLAIMED' || task.status === 'IN_PROGRESS') && (
                  <Link
                    to={`/volunteer/tasks/${task.id}/complete`}
                    className="rounded-lg bg-[#0F6A43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B5234]"
                  >
                    Complete Cleanup
                  </Link>
                )}
                <Link
                  to={`/volunteer/tasks/${task.id}`}
                  className="rounded-lg border border-[#CBD6CF] px-3.5 py-2 text-xs font-semibold text-[#122019] hover:border-[#0F6A43]"
                >
                  Open
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
