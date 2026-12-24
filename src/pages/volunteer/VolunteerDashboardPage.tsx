import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SafeImage } from '../../components/shared/SafeImage';
import { ReportStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { formatRelativeTime } from '../../lib/format';

export const VolunteerDashboardPage: React.FC = () => {
  const { currentUser, reports, getAreaName } = useApp();

  const available = reports.filter((r) => r.status === 'PENDING');
  const myVolunteerId = currentUser?.role === 'VOLUNTEER' ? currentUser.uid : 'user-volunteer-1';
  const myTasks = reports.filter((r) => r.claimedBy === myVolunteerId);
  const activeCount = myTasks.filter(
    (r) => r.status === 'CLAIMED' || r.status === 'IN_PROGRESS'
  ).length;
  const completedCount = myTasks.filter((r) => r.status === 'COMPLETED').length;

  return (
    <DashboardLayout
      section="VOLUNTEER"
      title={currentUser ? `Hello, ${currentUser.name.split(' ')[0]}` : 'Volunteer Dashboard'}
      subtitle="Claim nearby pending cleanup reports, submit before/after photos, and track your community impact."
      headerAction={
        <Link
          to="/volunteer/tasks"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6A43] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#0B5234]"
        >
          Browse Available Tasks
        </Link>
      }
    >
      <div className="grid grid-cols-2 divide-y divide-[#DDE4DF] rounded-xl border border-[#DDE4DF] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Available tasks', value: available.length },
          { label: 'My active tasks', value: activeCount },
          { label: 'Completed cleanups', value: completedCount },
          { label: 'Total claimed', value: myTasks.length },
        ].map((stat) => (
          <div key={stat.label} className="px-5 py-4">
            <div className="font-mono text-2xl font-medium text-[#122019] tabular-nums">
              {stat.value}
            </div>
            <div className="mt-0.5 text-xs text-[#4E6056]">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#DDE4DF] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E6ECE8] px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-[#122019]">
              Open reports needing volunteers
            </h2>
            <Link
              to="/volunteer/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6A43] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {available.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4E6056]">
              All current garbage reports have been claimed. Check back soon.
            </div>
          ) : (
            <div className="divide-y divide-[#E6ECE8]">
              {available.slice(0, 4).map((task) => (
                <Link
                  key={task.id}
                  to={`/volunteer/tasks/${task.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[#F7F9F8]"
                >
                  <SafeImage
                    src={task.imageURL}
                    alt={task.title}
                    className="h-14 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[#122019]">{task.title}</div>
                    <div className="mt-0.5 text-xs text-[#4E6056]">
                      {getAreaName(task.areaId)} · {task.category} ·{' '}
                      {formatRelativeTime(task.createdAt)}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#0F6A43] whitespace-nowrap">
                    Review
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#DDE4DF] bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E6ECE8] px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-[#122019]">Recent activity</h2>
            <Link
              to="/volunteer/my-tasks"
              className="text-xs font-semibold text-[#0F6A43] hover:underline"
            >
              My tasks
            </Link>
          </div>
          {myTasks.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4E6056]">
              No claimed tasks yet. Claim an open report to get started.
            </div>
          ) : (
            <div className="divide-y divide-[#E6ECE8]">
              {myTasks.slice(0, 4).map((task) => (
                <Link
                  key={task.id}
                  to={`/volunteer/tasks/${task.id}`}
                  className="block px-5 py-3.5 transition-colors hover:bg-[#F7F9F8]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-[#122019]">
                      {task.title}
                    </span>
                    <ReportStatusText status={task.status} />
                  </div>
                  <p className="mt-1 text-xs text-[#4E6056]">
                    {getAreaName(task.areaId)} · Updated {formatRelativeTime(task.updatedAt)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};
