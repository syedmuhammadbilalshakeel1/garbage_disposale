import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SafeImage } from '../../components/shared/SafeImage';
import { ReportStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { formatShortDate } from '../../lib/format';
import { ReportStatus } from '../../types';

export const ManageReportsPage: React.FC = () => {
  const {
    reports,
    getAreaName,
    getUserById,
    adminUpdateReportStatus,
    approveCleanup,
    reassignNearestDriver,
  } = useApp();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReportStatus>('ALL');

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q) ||
          getAreaName(r.areaId).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reports, query, statusFilter, getAreaName]);

  return (
    <DashboardLayout
      section="ADMIN"
      title="Manage Reports"
      subtitle="Search, inspect, moderate invalid reports, approve completion evidence, and update statuses."
    >
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#EAEFE9] p-1">
          {(['ALL', 'PENDING', 'CLAIMED', 'IN_PROGRESS', 'PENDING_VERIFICATION', 'COMPLETED', 'INVALID'] as const).map(
            (s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === s
                    ? 'bg-white text-[#122019] shadow-sm'
                    : 'text-[#4E6056] hover:text-[#122019]'
                }`}
              >
                {s === 'ALL' ? 'All' : s === 'PENDING_VERIFICATION' ? 'Review' : s.replace('_', ' ')}
              </button>
            )
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64746B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ID, title, or area..."
            className="w-full rounded-lg border border-[#CBD6CF] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0F6A43] focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#DDE4DF] bg-white">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DDE4DF] bg-[#F3F6F4] text-xs font-semibold text-[#3C4D43]">
              <th className="px-4 py-3">Report</th>
              <th className="px-4 py-3">Area & Date</th>
              <th className="px-4 py-3">Citizen / Collector</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6ECE8]">
            {filtered.map((report) => {
              const reporter = getUserById(report.reportedBy);
              const assignedDriver = getUserById(report.assignedDriverId);
              return (
                <tr key={report.id} className="hover:bg-[#F9FBFA]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={report.imageURL}
                        alt={report.title}
                        className="h-11 w-14 shrink-0 rounded-md object-cover"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/citizen/my-reports/${report.id}`}
                          className="line-clamp-1 font-semibold text-[#122019] hover:text-[#0F6A43]"
                        >
                          {report.title}
                        </Link>
                        <div className="font-mono text-xs text-[#64746B]">
                          {report.id} · {report.category}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4E6056]">
                    <div className="font-medium text-[#122019]">
                      {report.location.address || getAreaName(report.areaId)}
                    </div>
                    <div>{formatShortDate(report.createdAt)}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4E6056]">
                    <div className="font-medium text-[#122019]">{reporter?.name || 'Citizen'}</div>
                    <div className="text-[#0F6A43]">
                      {assignedDriver
                        ? `${assignedDriver.name}${
                            report.distanceKm !== undefined ? ` (${report.distanceKm.toFixed(2)} km)` : ''
                          }`
                        : 'Unassigned'}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <ReportStatusText status={report.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {report.status !== 'COMPLETED' && report.status !== 'INVALID' && (
                        <button
                          type="button"
                          onClick={() => reassignNearestDriver(report.id)}
                          className="rounded-md border border-[#CBD6CF] bg-white px-2.5 py-1 text-xs font-semibold text-[#122019] hover:border-[#0F6A43] hover:text-[#0F6A43]"
                        >
                          Nearest
                        </button>
                      )}
                      {report.status === 'PENDING_VERIFICATION' && (
                        <button
                          type="button"
                          onClick={() => approveCleanup(report.id)}
                          className="rounded-md bg-[#0F6A43] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0B5234]"
                        >
                          Approve
                        </button>
                      )}
                      <select
                        aria-label={`Change status for ${report.id}`}
                        value={report.status}
                        onChange={(e) =>
                          adminUpdateReportStatus(
                            report.id,
                            e.target.value as ReportStatus,
                            'Status updated from Manage Reports panel.'
                          )
                        }
                        className="rounded-md border border-[#CBD6CF] bg-white px-2 py-1 text-xs focus:border-[#0F6A43] focus:outline-none"
                      >
                        <option value="PENDING">Pending</option>
                        <option value="CLAIMED">Claimed</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="PENDING_VERIFICATION">Awaiting Review</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="INVALID">Invalid</option>
                      </select>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#4E6056]">
                  No reports match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};
