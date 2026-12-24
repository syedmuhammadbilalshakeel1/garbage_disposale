import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useApp } from '../../context/AppContext';

export const CitizenProfilePage: React.FC = () => {
  const { currentUser, areas, updateOwnProfile, notify, logout } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [areaId, setAreaId] = useState(currentUser?.areaId || areas[0]?.id || '');
  const [newPassword, setNewPassword] = useState('');

  if (!currentUser) {
    return (
      <DashboardLayout section="CITIZEN" title="Profile">
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-8 text-center text-sm text-[#4E6056]">
          Please sign in to edit your profile.
        </div>
      </DashboardLayout>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateOwnProfile({ name: name.trim(), phone: phone.trim(), areaId });
  };

  const handlePasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      notify('Enter at least 6 characters for the new password', 'error');
      return;
    }
    setNewPassword('');
    notify('Password update request saved for this frontend preview');
  };

  return (
    <DashboardLayout
      section="CITIZEN"
      title="Citizen Profile"
      subtitle="Manage your contact details, selected area for truck alerts, and account security."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-[#DDE4DF] bg-white p-6 lg:col-span-7"
        >
          <h2 className="font-display text-lg font-semibold text-[#122019]">Personal details</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cit-name" className="block text-sm font-medium text-[#122019]">
                Full name
              </label>
              <input
                id="cit-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cit-phone" className="block text-sm font-medium text-[#122019]">
                Phone number
              </label>
              <input
                id="cit-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cit-email" className="block text-sm font-medium text-[#122019]">
              Email address
            </label>
            <input
              id="cit-email"
              type="email"
              value={currentUser.email}
              disabled
              className="mt-1.5 w-full rounded-lg border border-[#E6ECE8] bg-[#F3F6F4] px-3.5 py-2.5 text-sm text-[#4E6056]"
            />
          </div>

          <div>
            <label htmlFor="cit-area" className="block text-sm font-medium text-[#122019]">
              Area for garbage truck alerts
            </label>
            <select
              id="cit-area"
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] bg-white px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
            >
              {areas
                .filter((a) => a.active)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.district})
                  </option>
                ))}
            </select>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
          >
            Save Changes
          </button>
        </form>

        <div className="space-y-6 lg:col-span-5">
          <form
            onSubmit={handlePasswordReset}
            className="space-y-4 rounded-xl border border-[#DDE4DF] bg-white p-6"
          >
            <h2 className="font-display text-base font-semibold text-[#122019]">Change password</h2>
            <div>
              <label htmlFor="cit-pass" className="block text-sm font-medium text-[#122019]">
                New password
              </label>
              <input
                id="cit-pass"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg border border-[#CBD6CF] bg-white px-4 py-2 text-xs font-semibold text-[#122019] hover:border-[#0F6A43]"
            >
              Update Password
            </button>
          </form>

          <div className="rounded-xl border border-[#DDE4DF] bg-white p-6">
            <h2 className="font-display text-base font-semibold text-[#122019]">Session</h2>
            <p className="mt-1 text-xs text-[#4E6056]">
              Sign out from this browser session.
            </p>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
            >
              Log Out
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
