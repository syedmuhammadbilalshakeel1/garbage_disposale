import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SafeImage } from '../../components/shared/SafeImage';
import { useApp } from '../../context/AppContext';
import { formatRelativeTime } from '../../lib/format';

export const AvailableTasksPage: React.FC = () => {
  const { reports, areas, currentUser, getAreaName, claimReport, notify } = useApp();
  const navigate = useNavigate();

  const [areaFilter, setAreaFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const pendingReports = useMemo(() => {
    return reports.filter((r) => {
      if (r.status !== 'PENDING') return false;
      if (areaFilter !== 'ALL' && r.areaId !== areaFilter) return false;
      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
      return true;
    });
  }, [reports, areaFilter, categoryFilter]);

  const categories = useMemo(
    () => Array.from(new Set(reports.map((r) => r.category))),
    [reports]
  );

  const handleClaim = (reportId: string) => {
    if (!currentUser || currentUser.role !== 'VOLUNTEER') {
      notify('Only a Volunteer account can claim cleanup tasks.', 'error');
      return;
    }
    const res = claimReport(reportId);
    if (!res.ok) {
      notify(res.error || 'Could not claim task', 'error');
      return;
    }
    navigate(`/volunteer/tasks/${reportId}`);
  };

  return (
    <DashboardLayout
      section="VOLUNTEER"
      title="Available Tasks"
      subtitle="Claiming a task locks it to your account so two volunteers cannot claim the same report."
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by area"
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className="rounded-lg border border-[#CBD6CF] bg-white px-3.5 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
        >
          <option value="ALL">All areas</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-[#CBD6CF] bg-white px-3.5 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
        >
          <option value="ALL">All categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <span className="text-xs text-[#4E6056]">
          {pendingReports.length} open task{pendingReports.length === 1 ? '' : 's'}
        </span>
      </div>

      {pendingReports.length === 0 ? (
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#122019]">No open tasks match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setAreaFilter('ALL');
              setCategoryFilter('ALL');
            }}
            className="mt-3 rounded-lg border border-[#CBD6CF] px-4 py-2 text-xs font-semibold text-[#122019] hover:border-[#0F6A43]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {pendingReports.map((task) => (
            <article
              key={task.id}
              className="flex flex-col overflow-hidden rounded-xl border border-[#DDE4DF] bg-white"
            >
              <SafeImage
                src={task.imageURL}
                alt={task.title}
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex flex-1 flex-col p-4">
                <div className="text-xs text-[#4E6056]">
                  {task.category} · {formatRelativeTime(task.createdAt)}
                </div>
                <h2 className="mt-1.5 font-display text-base font-semibold text-[#122019]">
                  {task.title}
                </h2>
                <p className="mt-1 text-xs text-[#4E6056]">{getAreaName(task.areaId)}</p>
                <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-[#3C4D43]">
                  {task.description}
                </p>
                <div className="mt-4 flex items-center gap-2 border-t border-[#E6ECE8] pt-3">
                  <button
                    type="button"
                    onClick={() => handleClaim(task.id)}
                    className="flex-1 rounded-lg bg-[#0F6A43] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B5234]"
                  >
                    Claim Task
                  </button>
                  <Link
                    to={`/volunteer/tasks/${task.id}`}
                    className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-xs font-semibold text-[#122019] hover:border-[#0F6A43]"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
