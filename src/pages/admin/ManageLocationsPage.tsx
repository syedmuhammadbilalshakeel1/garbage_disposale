import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { KarachiMap, MapMarkerItem } from '../../components/maps/KarachiMap';
import { useApp } from '../../context/AppContext';
import { LocationType } from '../../types';

export const ManageLocationsPage: React.FC = () => {
  const { locations, areas, getAreaName, addLocation, updateLocation, deleteLocation } = useApp();

  const [name, setName] = useState('');
  const [type, setType] = useState<LocationType>('WATER');
  const [hours, setHours] = useState('07:00 AM – 09:00 PM');
  const [areaId, setAreaId] = useState(areas[0]?.id || '');
  const [description, setDescription] = useState('');
  const [pin, setPin] = useState<{ lat: number; lng: number }>({
    lat: areas[0]?.center.lat ?? 24.8607,
    lng: areas[0]?.center.lng ?? 67.0511,
  });

  const markers: MapMarkerItem[] = locations.map((loc) => ({
    id: loc.id,
    lat: loc.location.lat,
    lng: loc.location.lng,
    title: loc.name,
    subtitle: `${loc.type === 'WATER' ? 'Water' : 'Shade'} · ${loc.hours}`,
    kind: loc.type === 'WATER' ? 'water' : 'shade',
  }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addLocation({
      name: name.trim(),
      type,
      hours: hours.trim(),
      areaId,
      description: description.trim() || 'Community heat-safety relief station.',
      location: { lat: pin.lat, lng: pin.lng, address: getAreaName(areaId) },
    });
    setName('');
    setDescription('');
  };

  return (
    <DashboardLayout
      section="ADMIN"
      title="Manage Water & Shade Locations"
      subtitle="Create, toggle, or remove heat-safety relief points by clicking directly on the Karachi map."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-[#DDE4DF] bg-white p-5 lg:col-span-5"
        >
          <h2 className="font-display text-lg font-semibold text-[#122019]">Add new station</h2>

          <div>
            <label htmlFor="loc-name" className="block text-xs font-medium text-[#122019]">
              Station name
            </label>
            <input
              id="loc-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Shaheed-e-Millat Water Kiosk"
              className="mt-1 w-full rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="loc-type" className="block text-xs font-medium text-[#122019]">
                Type
              </label>
              <select
                id="loc-type"
                value={type}
                onChange={(e) => setType(e.target.value as LocationType)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] bg-white px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              >
                <option value="WATER">Water Point</option>
                <option value="SHADE">Shade Shelter</option>
              </select>
            </div>
            <div>
              <label htmlFor="loc-hours" className="block text-xs font-medium text-[#122019]">
                Hours
              </label>
              <input
                id="loc-hours"
                type="text"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="loc-area" className="block text-xs font-medium text-[#122019]">
              Area
            </label>
            <select
              id="loc-area"
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#CBD6CF] bg-white px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            >
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="loc-desc" className="block text-xs font-medium text-[#122019]">
              Description
            </label>
            <textarea
              id="loc-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Chilled filtered water, seating benches, canopy cover..."
              className="mt-1 w-full rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>

          <div className="font-mono text-xs text-[#4E6056] tabular-nums">
            Selected pin: {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#0F6A43] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
          >
            Save Location
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-[#DDE4DF] bg-white p-4">
            <p className="mb-2 text-xs text-[#4E6056]">
              Click anywhere on the map to set coordinates for a new water or shade point.
            </p>
            <KarachiMap
              markers={markers}
              selectedPosition={pin}
              onSelectPosition={(lat, lng) => setPin({ lat, lng })}
              zoom={11}
              className="h-[320px] w-full"
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#DDE4DF] bg-white">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DDE4DF] bg-[#F3F6F4] text-xs font-semibold text-[#3C4D43]">
                  <th className="px-4 py-2.5">Station</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Area</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6ECE8]">
                {locations.map((loc) => (
                  <tr key={loc.id} className="hover:bg-[#F9FBFA]">
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-[#122019]">{loc.name}</div>
                      <div className="text-xs text-[#4E6056]">{loc.hours}</div>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-semibold">
                      <span
                        className={loc.type === 'WATER' ? 'text-[#0369A1]' : 'text-[#0F6A43]'}
                      >
                        {loc.type === 'WATER' ? 'Water' : 'Shade'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#4E6056]">
                      {getAreaName(loc.areaId)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateLocation(loc.id, { active: !loc.active })}
                          className="rounded border border-[#CBD6CF] px-2 py-1 text-xs font-medium text-[#122019]"
                        >
                          {loc.active ? 'Active' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLocation(loc.id)}
                          aria-label={`Delete ${loc.name}`}
                          className="rounded p-1 text-[#4E6056] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
