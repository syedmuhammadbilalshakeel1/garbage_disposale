import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SafeImage } from '../../components/shared/SafeImage';
import { ReportStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { formatShortDate } from '../../lib/format';
import { ReportStatus } from '../../types';

const FILTERS: { key: 'ALL' | ReportStatus; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'CLAIMED', label: 'Claimed' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

export const MyReportsPage: React.FC = () => {
  const { currentUser, reports, getAreaName } = useApp();
  const [filter, setFilter] = useState<'ALL' | ReportStatus>('ALL');
  const [query, setQuery] = useState('');

  const myReports = useMemo(() => {
    const owned =
      currentUser?.role === 'CITIZEN'
        ? reports.filter((r) => r.reportedBy === currentUser.uid)
        : reports;
    return owned.filter((r) => {
      if (filter !== 'ALL' && r.status !== filter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          getAreaName(r.areaId).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reports, currentUser, filter, query, getAreaName]);

  return (
    <DashboardLayout
      section="CITIZEN"
      title="My Reports"
      subtitle="Track every garbage report you have submitted and inspect cleanup completion proof."
      headerAction={
        <Link
          to="/citizen/report"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6A43] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#0B5234]"
        >
          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
          New Report
        </Link>
      }
    >
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#EAEFE9] p-1">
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

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64746B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reports..."
            className="w-full rounded-lg border border-[#CBD6CF] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0F6A43] focus:outline-none"
          />
        </div>
      </div>

      {myReports.length === 0 ? (
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#122019]">No matching reports found.</p>
          <p className="mt-1 text-xs text-[#4E6056]">
            Try changing the status filter or submit a new street report.
          </p>
          <Link
            to="/citizen/report"
            className="mt-4 inline-flex rounded-lg bg-[#0F6A43] px-4 py-2 text-xs font-semibold text-white"
          >
            Report Garbage
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {myReports.map((report) => (
            <Link
              key={report.id}
              to={`/citizen/my-reports/${report.id}`}
              className="flex flex-col overflow-hidden rounded-xl border border-[#DDE4DF] bg-white transition-colors hover:border-[#0F6A43]"
            >
              <div className="flex flex-1 gap-4 p-4">
                <SafeImage
                  src={report.imageURL}
                  alt={report.title}
                  className="h-24 w-28 shrink-0 rounded-lg object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#64746B]">{report.id}</span>
                      <ReportStatusText status={report.status} />
                    </div>
                    <h2 className="mt-1.5 line-clamp-2 font-display text-base font-semibold text-[#122019]">
                      {report.title}
                    </h2>
                  </div>
                  <div className="mt-2 text-xs text-[#4E6056]">
                    {report.category} · {getAreaName(report.areaId)} ·{' '}
                    {formatShortDate(report.createdAt)}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
