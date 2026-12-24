import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useApp } from '../../context/AppContext';

export const ManageAreasPage: React.FC = () => {
  const { areas, users, addArea, addPresetAreas, updateArea } = useApp();
  const [addingPresets, setAddingPresets] = useState(false);

  const [name, setName] = useState('');
  const [district, setDistrict] = useState('East District');
  const [lat, setLat] = useState('24.8800');
  const [lng, setLng] = useState('67.0700');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addArea(name, district, Number(lat) || 24.8607, Number(lng) || 67.0511);
    setName('');
  };

  return (
    <DashboardLayout
      section="ADMIN"
      title="Manage Areas"
      subtitle="Add or toggle Karachi neighborhoods and sectors stored in Firebase Firestore."
      headerAction={
        areas.length === 0 ? (
          <button
            type="button"
            disabled={addingPresets}
            onClick={async () => {
              setAddingPresets(true);
              try {
                await addPresetAreas();
              } finally {
                setAddingPresets(false);
              }
            }}
            className="rounded-lg bg-[#0F6A43] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#0B5234] disabled:opacity-60"
          >
            {addingPresets ? 'Saving...' : 'Add Karachi Standard Areas'}
          </button>
        ) : undefined
      }
    >
      <form
        onSubmit={handleSubmit}
        className="mb-6 grid gap-3 rounded-xl border border-[#DDE4DF] bg-white p-5 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="text"
          required
          placeholder="Area name (e.g. Malir Cantt)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none lg:col-span-2"
        />
        <input
          type="text"
          placeholder="District"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            aria-label="Center latitude"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            className="rounded-lg border border-[#CBD6CF] px-2.5 py-2 font-mono text-xs"
          />
          <input
            type="text"
            aria-label="Center longitude"
            value={lng}
            onChange={(e) => setLng(e.target.value)}
            className="rounded-lg border border-[#CBD6CF] px-2.5 py-2 font-mono text-xs"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#0F6A43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B5234]"
        >
          Add Area
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#DDE4DF] bg-white">
        <table className="w-full min-w-[620px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DDE4DF] bg-[#F3F6F4] text-xs font-semibold text-[#3C4D43]">
              <th className="px-5 py-3">Area</th>
              <th className="px-5 py-3">District</th>
              <th className="px-5 py-3">Coordinates</th>
              <th className="px-5 py-3 text-right">Registered Citizens</th>
              <th className="px-5 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6ECE8]">
            {areas.map((area) => {
              const citizenCount = users.filter(
                (u) => u.role === 'CITIZEN' && u.areaId === area.id
              ).length;
              return (
                <tr key={area.id} className="hover:bg-[#F9FBFA]">
                  <td className="px-5 py-3.5 font-semibold text-[#122019]">{area.name}</td>
                  <td className="px-5 py-3.5 text-xs text-[#4E6056]">{area.district}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#4E6056] tabular-nums">
                    {area.center.lat.toFixed(4)}, {area.center.lng.toFixed(4)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs text-[#122019] tabular-nums">
                    {citizenCount}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => updateArea(area.id, { active: !area.active })}
                      className="rounded border border-[#CBD6CF] px-2.5 py-1 text-xs font-semibold text-[#122019]"
                    >
                      {area.active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};
