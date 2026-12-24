import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useApp } from '../../context/AppContext';
import { FIREBASE_CONFIG_META } from '../../lib/firebase';

export const AdminSettingsPage: React.FC = () => {
  const { settings, updateSettings, addPresetAreas, areas } = useApp();

  const [requireAdminVerification, setRequireAdminVerification] = useState(
    settings.requireAdminVerification
  );
  const [truckComingTemplate, setTruckComingTemplate] = useState(settings.truckComingTemplate);
  const [tripCancelledTemplate, setTripCancelledTemplate] = useState(
    settings.tripCancelledTemplate
  );
  const [citySupportPhone, setCitySupportPhone] = useState(settings.citySupportPhone);
  const [pushBatchSize, setPushBatchSize] = useState(settings.pushBatchSize);
  const [savingAreas, setSavingAreas] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      requireAdminVerification,
      truckComingTemplate,
      tripCancelledTemplate,
      citySupportPhone,
      pushBatchSize,
    });
  };

  return (
    <DashboardLayout
      section="ADMIN"
      title="Admin Settings"
      subtitle="Configure cleanup verification workflow and notification templates stored in Firebase Firestore."
    >
      <div className="max-w-3xl space-y-6">
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-xl border border-[#DDE4DF] bg-white p-6"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#E6ECE8] pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#122019]">
                Require admin verification before completion
              </h2>
              <p className="mt-0.5 text-xs text-[#4E6056]">
                When enabled, volunteer cleanup submissions enter Awaiting Review until approved in
                Manage Reports.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRequireAdminVerification((prev) => !prev)}
              className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                requireAdminVerification
                  ? 'bg-[#0F6A43] text-white'
                  : 'border border-[#CBD6CF] bg-[#F3F6F4] text-[#3C4D43]'
              }`}
            >
              {requireAdminVerification ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div>
            <label htmlFor="tpl-coming" className="block text-sm font-medium text-[#122019]">
              Truck coming alert template
            </label>
            <input
              id="tpl-coming"
              type="text"
              value={truckComingTemplate}
              onChange={(e) => setTruckComingTemplate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
            <p className="mt-1 text-xs text-[#4E6056]">
              Placeholders: <code className="font-mono">{'{truckNumber}'}</code> and{' '}
              <code className="font-mono">{'{area}'}</code>
            </p>
          </div>

          <div>
            <label htmlFor="tpl-cancel" className="block text-sm font-medium text-[#122019]">
              Trip cancelled alert template
            </label>
            <input
              id="tpl-cancel"
              type="text"
              value={tripCancelledTemplate}
              onChange={(e) => setTripCancelledTemplate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sup-phone" className="block text-sm font-medium text-[#122019]">
                Support helpline
              </label>
              <input
                id="sup-phone"
                type="text"
                value={citySupportPhone}
                onChange={(e) => setCitySupportPhone(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="batch-size" className="block text-sm font-medium text-[#122019]">
                Notification batch size
              </label>
              <input
                id="batch-size"
                type="number"
                min={50}
                max={500}
                value={pushBatchSize}
                onChange={(e) => setPushBatchSize(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 font-mono text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
          >
            Save Settings to Firebase
          </button>
        </form>

        <section className="rounded-xl border border-[#DDE4DF] bg-white p-6">
          <h2 className="font-display text-base font-semibold text-[#122019]">
            Connected Firebase Database
          </h2>
          <dl className="mt-3 space-y-1.5 text-xs text-[#4E6056]">
            <div>
              <dt className="inline font-semibold text-[#122019]">Project ID: </dt>
              <dd className="inline font-mono">{FIREBASE_CONFIG_META.projectId}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-[#122019]">Database ID: </dt>
              <dd className="inline font-mono">{FIREBASE_CONFIG_META.firestoreDatabaseId}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-[#122019]">Areas stored: </dt>
              <dd className="inline font-mono">{areas.length}</dd>
            </div>
          </dl>
          <button
            type="button"
            disabled={savingAreas}
            onClick={async () => {
              setSavingAreas(true);
              try {
                await addPresetAreas();
              } finally {
                setSavingAreas(false);
              }
            }}
            className="mt-4 rounded-lg border border-[#0F6A43] bg-white px-4 py-2 text-xs font-semibold text-[#0F6A43] hover:bg-[#EAF3EE] disabled:opacity-50"
          >
            {savingAreas ? 'Saving...' : 'Save Standard Karachi Neighborhood Areas'}
          </button>
        </section>
      </div>
    </DashboardLayout>
  );
};
