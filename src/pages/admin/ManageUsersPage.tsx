import React, { useMemo, useState } from 'react';
import { Search, ShieldPlus, UserPlus } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useApp } from '../../context/AppContext';
import { KARACHI_AREA_PRESETS } from '../../data/constants';
import { roleLabel } from '../../lib/format';
import { Role } from '../../types';

export const ManageUsersPage: React.FC = () => {
  const {
    users,
    areas,
    trucks,
    getAreaName,
    createDriverAccount,
    createAdminAccount,
    updateUserAdmin,
    notify,
  } = useApp();

  const areaOptions = areas.length > 0 ? areas : KARACHI_AREA_PRESETS;

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [activeForm, setActiveForm] = useState<'NONE' | 'DRIVER' | 'ADMIN'>('DRIVER');

  const [driverName, setDriverName] = useState('');
  const [driverEmail, setDriverEmail] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverAreaId, setDriverAreaId] = useState(areaOptions[0]?.id || 'area-gulshan');
  const [driverPassword, setDriverPassword] = useState('');
  const [driverConfirmPassword, setDriverConfirmPassword] = useState('');
  const [driverBusy, setDriverBusy] = useState(false);

  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminAreaId, setAdminAreaId] = useState(areaOptions[0]?.id || 'area-gulshan');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);

  const [createdBanner, setCreatedBanner] = useState<{
    kind: 'DRIVER' | 'ADMIN';
    name: string;
    email: string;
    truckNumber?: string;
  } | null>(null);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      }
      return true;
    });
  }, [users, query, roleFilter]);

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (driverPassword !== driverConfirmPassword) {
      notify('Collector password and confirm password do not match.', 'error');
      return;
    }
    setDriverBusy(true);
    try {
      const res = await createDriverAccount({
        name: driverName,
        email: driverEmail,
        password: driverPassword,
        phone: driverPhone,
        areaId: driverAreaId || areaOptions[0]?.id || 'area-gulshan',
      });
      if (!res.ok) {
        notify(res.error || 'Could not create collector account', 'error');
        return;
      }
      setCreatedBanner({
        kind: 'DRIVER',
        name: driverName.trim(),
        email: driverEmail.trim().toLowerCase(),
        truckNumber: res.truckNumber,
      });
      setDriverName('');
      setDriverEmail('');
      setDriverPhone('');
      setDriverPassword('');
      setDriverConfirmPassword('');
    } finally {
      setDriverBusy(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword !== adminConfirmPassword) {
      notify('Password and confirm password do not match.', 'error');
      return;
    }
    setAdminBusy(true);
    try {
      const res = await createAdminAccount({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        phone: adminPhone,
        areaId: adminAreaId || areaOptions[0]?.id || 'area-gulshan',
      });
      if (!res.ok) {
        notify(res.error || 'Could not create admin account', 'error');
        return;
      }
      setCreatedBanner({
        kind: 'ADMIN',
        name: adminName.trim(),
        email: res.email || adminEmail.trim().toLowerCase(),
      });
      setAdminName('');
      setAdminEmail('');
      setAdminPhone('');
      setAdminPassword('');
      setAdminConfirmPassword('');
    } finally {
      setAdminBusy(false);
    }
  };

  return (
    <DashboardLayout
      section="ADMIN"
      title="Manage Users & Collectors"
      subtitle="All user accounts are stored directly in Firebase. Create new Admin or Collector accounts, or change any registered user's role."
      headerAction={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveForm((prev) => (prev === 'ADMIN' ? 'NONE' : 'ADMIN'))}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              activeForm === 'ADMIN'
                ? 'border-[#0F6A43] bg-[#E8F3ED] text-[#0F6A43]'
                : 'border-[#CBD6CF] bg-white text-[#122019] hover:border-[#0F6A43]'
            }`}
          >
            <ShieldPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Admin Account
          </button>
          <button
            type="button"
            onClick={() => setActiveForm((prev) => (prev === 'DRIVER' ? 'NONE' : 'DRIVER'))}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6A43] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#0B5234]"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            {activeForm === 'DRIVER' ? 'Hide Collector Form' : 'Add Collector Unit'}
          </button>
        </div>
      }
    >
      {createdBanner && (
        <div className="mb-5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm text-[#166534]">
          {createdBanner.kind === 'ADMIN' ? (
            <>
              <div className="font-semibold">
                Admin account created in Firebase Auth & Firestore for {createdBanner.name}
              </div>
              <p className="mt-1 text-xs">
                Email:{' '}
                <span className="font-mono font-semibold text-[#122019]">{createdBanner.email}</span>.
                A verification email was sent to this inbox — open the link once, then log in from{' '}
                <strong className="text-[#122019]">Login → Admin</strong> with email and password.
              </p>
            </>
          ) : (
            <>
              <div className="font-semibold">
                Collector account created in Firebase Auth & Firestore for {createdBanner.name}
                {createdBanner.truckNumber ? ` · Truck ${createdBanner.truckNumber}` : ''}
              </div>
              <p className="mt-1 text-xs">
                Email:{' '}
                <span className="font-mono font-semibold text-[#122019]">{createdBanner.email}</span>.
                This collector can now log in immediately from{' '}
                <strong className="text-[#122019]">Login → Collector</strong> with this email and
                password to open the Collector Dashboard.
              </p>
            </>
          )}
        </div>
      )}

      {activeForm === 'ADMIN' && (
        <form
          onSubmit={handleCreateAdmin}
          className="mb-6 rounded-xl border border-[#DDE4DF] bg-white p-5"
        >
          <div className="mb-3">
            <h2 className="font-display text-base font-semibold text-[#122019]">
              Create New Admin Account
            </h2>
            <p className="text-xs text-[#4E6056]">
              Creates a real Firebase Authentication account and saves the Admin role in Firestore
              without signing you out. No passwords are stored in Firestore.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Admin full name"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="admin@yourdomain.com"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
            <input
              type="tel"
              placeholder="+92 300 0000000"
              value={adminPhone}
              onChange={(e) => setAdminPhone(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
            <select
              aria-label="Admin home area"
              value={adminAreaId}
              onChange={(e) => setAdminAreaId(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] bg-white px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            >
              {areaOptions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min. 6 chars)"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Confirm password"
              value={adminConfirmPassword}
              onChange={(e) => setAdminConfirmPassword(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="submit"
              disabled={adminBusy}
              className="rounded-lg bg-[#0F6A43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5234] disabled:opacity-60"
            >
              {adminBusy ? 'Creating Admin...' : 'Create Admin Account'}
            </button>
          </div>
        </form>
      )}

      {activeForm === 'DRIVER' && (
        <form
          onSubmit={handleCreateDriver}
          className="mb-6 rounded-xl border border-[#DDE4DF] bg-white p-5"
        >
          <div className="mb-3">
            <h2 className="font-display text-base font-semibold text-[#122019]">
              Add Garbage Collector & Truck Unit
            </h2>
            <p className="text-xs text-[#4E6056]">
              Creates a real Firebase Authentication account, saves the collector profile, dispatch
              coordinates, and assigned truck directly to Firebase Firestore without signing you
              out. No passwords are stored in Firestore.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Collector full name"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="collector@karachi.org"
              value={driverEmail}
              onChange={(e) => setDriverEmail(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
            <input
              type="tel"
              required
              placeholder="+92 300 0000000"
              value={driverPhone}
              onChange={(e) => setDriverPhone(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
            <select
              aria-label="Collector starting depot area"
              value={driverAreaId}
              onChange={(e) => setDriverAreaId(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] bg-white px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            >
              {areaOptions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min. 6 chars)"
              value={driverPassword}
              onChange={(e) => setDriverPassword(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Confirm password"
              value={driverConfirmPassword}
              onChange={(e) => setDriverConfirmPassword(e.target.value)}
              className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="submit"
              disabled={driverBusy}
              className="rounded-lg bg-[#0F6A43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5234] disabled:opacity-60"
            >
              {driverBusy ? 'Creating Collector...' : 'Create Collector & Truck in Firebase'}
            </button>
          </div>
        </form>
      )}

      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#EAEFE9] p-1">
          {(['ALL', 'CITIZEN', 'VOLUNTEER', 'DRIVER', 'ADMIN'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                roleFilter === r
                  ? 'bg-white text-[#122019] shadow-sm'
                  : 'text-[#4E6056] hover:text-[#122019]'
              }`}
            >
              {r === 'ALL' ? 'All' : r === 'DRIVER' ? 'Collectors' : roleLabel(r)}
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
            placeholder="Search name or email..."
            className="w-full rounded-lg border border-[#CBD6CF] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0F6A43] focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#DDE4DF] bg-white">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DDE4DF] bg-[#F3F6F4] text-xs font-semibold text-[#3C4D43]">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Area / Truck</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6ECE8]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#4E6056]">
                  No users found in Firebase yet.
                </td>
              </tr>
            ) : (
              filtered.map((user) => {
                const truck = trucks.find((t) => t.driverId === user.uid);
                return (
                  <tr key={user.uid} className="hover:bg-[#F9FBFA]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#122019]">{user.name}</div>
                      <div className="text-xs text-[#4E6056]">
                        {user.email}
                        {user.phone ? ` · ${user.phone}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4E6056]">
                      <div>{getAreaName(user.areaId)}</div>
                      {truck && (
                        <div className="font-mono text-[#0F6A43]">{truck.truckNumber}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#122019]">
                      <select
                        aria-label={`Change role for ${user.name}`}
                        value={user.role}
                        onChange={(e) =>
                          updateUserAdmin(user.uid, { role: e.target.value as Role })
                        }
                        className="rounded-md border border-[#CBD6CF] bg-white px-2 py-1 text-xs font-medium"
                      >
                        <option value="CITIZEN">Citizen</option>
                        <option value="VOLUNTEER">Volunteer</option>
                        <option value="DRIVER">Garbage Collector</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={
                          user.accountStatus === 'ACTIVE' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }
                      >
                        {user.accountStatus === 'ACTIVE' ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          updateUserAdmin(user.uid, {
                            accountStatus: user.accountStatus === 'ACTIVE' ? 'DISABLED' : 'ACTIVE',
                          })
                        }
                        className="rounded-md border border-[#CBD6CF] px-2.5 py-1 text-xs font-semibold text-[#122019] hover:border-[#0F6A43]"
                      >
                        {user.accountStatus === 'ACTIVE' ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};
