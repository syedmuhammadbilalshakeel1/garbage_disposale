import React, { useMemo, useState } from 'react';
import { Clock, MapPin, Plus, Search, Trash2, UserCheck, Users } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useApp } from '../../context/AppContext';
import { KARACHI_AREA_PRESETS } from '../../data/constants';
import { formatShortDate } from '../../lib/format';
import { CleanupServiceStatus } from '../../types';

const STATUS_STYLE: Record<CleanupServiceStatus, string> = {
  SCHEDULED: 'bg-[#FEF3C7] text-[#92400E]',
  ACTIVE: 'bg-[#DCFCE7] text-[#166534]',
  COMPLETED: 'bg-[#E2E8F0] text-[#334155]',
};

export const ManageVolunteersPage: React.FC = () => {
  const {
    cleanupServices,
    areas,
    getAreaName,
    addCleanupService,
    updateCleanupService,
    deleteCleanupService,
    notify,
  } = useApp();

  const areaOptions = areas.length > 0 ? areas : KARACHI_AREA_PRESETS;

  const [showForm, setShowForm] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CleanupServiceStatus>('ALL');

  const [userName, setUserName] = useState('');
  const [timing, setTiming] = useState('');
  const [areaId, setAreaId] = useState(areaOptions[0]?.id || 'area-gulshan');
  const [locationDirection, setLocationDirection] = useState('');
  const [headName, setHeadName] = useState('');
  const [mopperCount, setMopperCount] = useState('4');
  const [mopperNames, setMopperNames] = useState('');
  const [status, setStatus] = useState<CleanupServiceStatus>('SCHEDULED');

  const filtered = useMemo(() => {
    return cleanupServices.filter((svc) => {
      if (statusFilter !== 'ALL' && svc.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          svc.userName.toLowerCase().includes(q) ||
          svc.headName.toLowerCase().includes(q) ||
          svc.locationDirection.toLowerCase().includes(q) ||
          svc.mopperNames.toLowerCase().includes(q) ||
          getAreaName(svc.areaId).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cleanupServices, statusFilter, search, getAreaName]);

  const totalMoppers = useMemo(
    () => cleanupServices.reduce((sum, s) => sum + (s.mopperCount || 0), 0),
    [cleanupServices]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const countNum = Math.min(50, Math.max(1, Number(mopperCount) || 1));
    const res = addCleanupService({
      userName,
      timing,
      areaId: areaId || areaOptions[0]?.id || 'area-gulshan',
      locationDirection,
      headName,
      mopperCount: countNum,
      mopperNames,
      status,
    });
    if (!res.ok) {
      notify(res.error || 'Could not add cleanup service.', 'error');
      return;
    }
    setUserName('');
    setTiming('');
    setLocationDirection('');
    setHeadName('');
    setMopperCount('4');
    setMopperNames('');
    setStatus('SCHEDULED');
  };

  return (
    <DashboardLayout
      section="ADMIN"
      title="Cleanup Service"
      subtitle="Manage mopping & cleanup teams, timings, street directions, team heads, and assigned moppers. Saved directly in Firebase."
      headerAction={
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6A43] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#0B5234]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {showForm ? 'Hide Service Form' : 'Add Cleanup Service'}
        </button>
      }
    >
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-4">
          <div className="text-xs font-medium text-[#4E6056]">Total Cleanup Services</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#122019]">
            {cleanupServices.length}
          </div>
        </div>
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-4">
          <div className="text-xs font-medium text-[#4E6056]">Active Teams</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#0F6A43]">
            {cleanupServices.filter((s) => s.status === 'ACTIVE').length}
          </div>
        </div>
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-4">
          <div className="text-xs font-medium text-[#4E6056]">Total Assigned Moppers</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#122019]">{totalMoppers}</div>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="mb-6 rounded-xl border border-[#DDE4DF] bg-white p-5"
        >
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#122019]">
              Add Mopping / Cleanup Service
            </h2>
            <p className="text-xs text-[#4E6056]">
              Specify assigned user/team name, timing, exact direction where mopping will take
              place, team head, number of moppers, and their names.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="svc-user" className="block text-xs font-medium text-[#122019]">
                User / Team Name
              </label>
              <input
                id="svc-user"
                type="text"
                required
                minLength={2}
                maxLength={100}
                placeholder="e.g. Tariq Mahmood / Team A"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="svc-timing" className="block text-xs font-medium text-[#122019]">
                Timing
              </label>
              <input
                id="svc-timing"
                type="text"
                required
                minLength={2}
                maxLength={80}
                placeholder="e.g. 07:00 AM - 11:00 AM"
                value={timing}
                onChange={(e) => setTiming(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="svc-area" className="block text-xs font-medium text-[#122019]">
                Area
              </label>
              <select
                id="svc-area"
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] bg-white px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              >
                {areaOptions.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.district})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="svc-head" className="block text-xs font-medium text-[#122019]">
                Team Head Name
              </label>
              <input
                id="svc-head"
                type="text"
                required
                minLength={2}
                maxLength={100}
                placeholder="e.g. Kamran Qureshi"
                value={headName}
                onChange={(e) => setHeadName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="svc-count" className="block text-xs font-medium text-[#122019]">
                Number of Moppers
              </label>
              <input
                id="svc-count"
                type="number"
                required
                min={1}
                max={50}
                value={mopperCount}
                onChange={(e) => setMopperCount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="svc-status" className="block text-xs font-medium text-[#122019]">
                Status
              </label>
              <select
                id="svc-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as CleanupServiceStatus)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] bg-white px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              >
                <option value="SCHEDULED">Scheduled</option>
                <option value="ACTIVE">Active (Mopping Now)</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="svc-direction" className="block text-xs font-medium text-[#122019]">
                Location & Direction (where mopping will be done)
              </label>
              <input
                id="svc-direction"
                type="text"
                required
                minLength={3}
                maxLength={300}
                placeholder="e.g. Start from University Road Gate → Block 13-D Main Market → Civic Centre Flyover side lane"
                value={locationDirection}
                onChange={(e) => setLocationDirection(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="svc-moppers" className="block text-xs font-medium text-[#122019]">
                Moppers Names (with Head)
              </label>
              <textarea
                id="svc-moppers"
                rows={2}
                maxLength={800}
                placeholder="Comma separated names, e.g. Ali Raza, Bilal Khan, Hamza Ahmed, Waqas Siddiqui"
                value={mopperNames}
                onChange={(e) => setMopperNames(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-[#0F6A43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5234]"
            >
              Save Cleanup Service to Firebase
            </button>
          </div>
        </form>
      )}

      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#EAEFE9] p-1">
          {(['ALL', 'SCHEDULED', 'ACTIVE', 'COMPLETED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-[#122019] shadow-sm'
                  : 'text-[#4E6056] hover:text-[#122019]'
              }`}
            >
              {st === 'ALL'
                ? 'All'
                : st === 'SCHEDULED'
                  ? 'Scheduled'
                  : st === 'ACTIVE'
                    ? 'Active'
                    : 'Completed'}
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
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user, head, location..."
            className="w-full rounded-lg border border-[#CBD6CF] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0F6A43] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#122019]">No cleanup services added yet</p>
          <p className="mt-1 text-xs text-[#4E6056]">
            Use the form above to add mopping timing, direction, team head, and moppers.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#DDE4DF] bg-white">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DDE4DF] bg-[#F3F6F4] text-xs font-semibold text-[#3C4D43]">
                <th className="px-4 py-3">User / Team</th>
                <th className="px-4 py-3">Timing</th>
                <th className="px-4 py-3">Location & Direction</th>
                <th className="px-4 py-3">Head & Moppers</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECE8]">
              {filtered.map((svc) => {
                const mopperList = svc.mopperNames
                  .split(',')
                  .map((n) => n.trim())
                  .filter(Boolean);
                return (
                  <tr key={svc.id} className="align-top hover:bg-[#F9FBFA]">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#122019]">{svc.userName}</div>
                      <div className="mt-0.5 text-xs text-[#64746B]">
                        Added {formatShortDate(svc.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#122019]">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#0F6A43]" aria-hidden="true" />
                        <span>{svc.timing}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-semibold text-[#0F6A43]">
                        {getAreaName(svc.areaId)}
                      </div>
                      <div className="mt-0.5 flex items-start gap-1 text-xs leading-relaxed text-[#4E6056]">
                        <MapPin
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64746B]"
                          aria-hidden="true"
                        />
                        <span>{svc.locationDirection}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#122019]">
                        <UserCheck
                          className="h-3.5 w-3.5 shrink-0 text-[#0F6A43]"
                          aria-hidden="true"
                        />
                        <span>Head: {svc.headName}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#4E6056]">
                        <Users className="h-3.5 w-3.5 shrink-0 text-[#64746B]" aria-hidden="true" />
                        <span>{svc.mopperCount} Moppers</span>
                      </div>
                      {mopperList.length > 0 && (
                        <div className="mt-1.5 text-xs leading-relaxed text-[#4E6056]">
                          {mopperList.join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Change status for ${svc.userName}`}
                        value={svc.status}
                        onChange={(e) =>
                          updateCleanupService(svc.id, {
                            status: e.target.value as CleanupServiceStatus,
                          })
                        }
                        className={`rounded-md border border-[#CBD6CF] px-2 py-1 text-xs font-semibold ${STATUS_STYLE[svc.status]}`}
                      >
                        <option value="SCHEDULED">Scheduled</option>
                        <option value="ACTIVE">Active</option>
                        <option value="COMPLETED">Completed</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteCleanupService(svc.id)}
                        aria-label={`Delete ${svc.userName}`}
                        className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
};
