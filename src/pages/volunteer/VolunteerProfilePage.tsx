import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useApp } from '../../context/AppContext';
import { formatShortDate } from '../../lib/format';

export const VolunteerProfilePage: React.FC = () => {
  const { currentUser, reports, cleanups, updateOwnProfile, logout, getAreaName } = useApp();
  const navigate = useNavigate();

  const volunteerId = currentUser?.role === 'VOLUNTEER' ? currentUser.uid : 'user-volunteer-1';
  const myCleanups = cleanups.filter((c) => c.volunteerId === volunteerId);
  const myClaimed = reports.filter((r) => r.claimedBy === volunteerId);

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateOwnProfile({ name: name.trim(), phone: phone.trim() });
  };

  return (
    <DashboardLayout
      section="VOLUNTEER"
      title="Volunteer Profile"
      subtitle="View your contribution totals, completed cleanup log, and editable contact details."
    >
      <div className="mb-6 grid grid-cols-3 divide-x divide-[#DDE4DF] rounded-xl border border-[#DDE4DF] bg-white">
        <div className="px-5 py-4">
          <div className="font-mono text-2xl font-medium text-[#122019] tabular-nums">
            {myClaimed.length}
          </div>
          <div className="mt-0.5 text-xs text-[#4E6056]">Tasks claimed</div>
        </div>
        <div className="px-5 py-4">
          <div className="font-mono text-2xl font-medium text-[#122019] tabular-nums">
            {myCleanups.length}
          </div>
          <div className="mt-0.5 text-xs text-[#4E6056]">Evidence logs</div>
        </div>
        <div className="px-5 py-4">
          <div className="font-mono text-2xl font-medium text-[#122019] tabular-nums">
            {myClaimed.filter((r) => r.status === 'COMPLETED').length}
          </div>
          <div className="mt-0.5 text-xs text-[#4E6056]">Completed cleanups</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-[#DDE4DF] bg-white p-6 lg:col-span-6"
        >
          <h2 className="font-display text-lg font-semibold text-[#122019]">Contact details</h2>
          <div>
            <label htmlFor="vol-name" className="block text-sm font-medium text-[#122019]">
              Full name
            </label>
            <input
              id="vol-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="vol-phone" className="block text-sm font-medium text-[#122019]">
              Phone number
            </label>
            <input
              id="vol-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="submit"
              className="rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="text-xs font-semibold text-[#B91C1C] hover:underline"
            >
              Log Out
            </button>
          </div>
        </form>

        <section className="rounded-xl border border-[#DDE4DF] bg-white p-6 lg:col-span-6">
          <h2 className="font-display text-lg font-semibold text-[#122019]">
            Completed task history
          </h2>
          {myClaimed.length === 0 ? (
            <p className="mt-3 text-sm text-[#4E6056]">No completed tasks recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#E6ECE8]">
              {myClaimed.map((task) => (
                <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="text-sm font-semibold text-[#122019]">{task.title}</div>
                  <div className="mt-0.5 text-xs text-[#4E6056]">
                    {getAreaName(task.areaId)} · {formatShortDate(task.updatedAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};
