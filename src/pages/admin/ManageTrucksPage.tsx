import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { TripStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../lib/format';

export const ManageTrucksPage: React.FC = () => {
  const { trucks, users, trips, getAreaName, addTruck, updateTruck } = useApp();
  const drivers = users.filter((u) => u.role === 'DRIVER');

  const [truckNumber, setTruckNumber] = useState('');
  const [label, setLabel] = useState('');
  const [capacityTons, setCapacityTons] = useState(6);
  const [driverId, setDriverId] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!truckNumber.trim()) return;
    addTruck(truckNumber, label || 'Collection Unit', capacityTons, driverId || null);
    setTruckNumber('');
    setLabel('');
    setDriverId('');
  };

  return (
    <DashboardLayout
      section="ADMIN"
      title="Manage Trucks"
      subtitle="Add garbage collection trucks, assign drivers, and review trip dispatch history."
    >
      <form
        onSubmit={handleAdd}
        className="mb-6 grid gap-3 rounded-xl border border-[#DDE4DF] bg-white p-5 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="text"
          required
          placeholder="Truck number (e.g. KHI-TRK-25)"
          value={truckNumber}
          onChange={(e) => setTruckNumber(e.target.value)}
          className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
        />
        <input
          type="text"
          placeholder="Unit label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
        />
        <input
          type="number"
          min={1}
          max={25}
          value={capacityTons}
          onChange={(e) => setCapacityTons(Number(e.target.value))}
          className="rounded-lg border border-[#CBD6CF] px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
        />
        <select
          value={driverId}
          onChange={(e) => setDriverId(e.target.value)}
          className="rounded-lg border border-[#CBD6CF] bg-white px-3 py-2 text-sm focus:border-[#0F6A43] focus:outline-none"
        >
          <option value="">Unassigned</option>
          {drivers.map((d) => (
            <option key={d.uid} value={d.uid}>
              {d.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-[#0F6A43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B5234]"
        >
          Add Truck
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#DDE4DF] bg-white">
        <table className="w-full min-w-[660px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DDE4DF] bg-[#F3F6F4] text-xs font-semibold text-[#3C4D43]">
              <th className="px-5 py-3">Truck</th>
              <th className="px-5 py-3">Capacity</th>
              <th className="px-5 py-3">Assigned Driver</th>
              <th className="px-5 py-3">Trip State</th>
              <th className="px-5 py-3 text-right">Active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6ECE8]">
            {trucks.map((truck) => (
              <tr key={truck.id} className="hover:bg-[#F9FBFA]">
                <td className="px-5 py-3.5">
                  <div className="font-mono text-sm font-semibold text-[#122019]">
                    {truck.truckNumber}
                  </div>
                  <div className="text-xs text-[#4E6056]">{truck.label}</div>
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-[#4E6056] tabular-nums">
                  {truck.capacityTons} tons
                </td>
                <td className="px-5 py-3.5">
                  <select
                    aria-label={`Assign driver for ${truck.truckNumber}`}
                    value={truck.driverId || ''}
                    onChange={(e) =>
                      updateTruck(truck.id, { driverId: e.target.value || null })
                    }
                    className="rounded-md border border-[#CBD6CF] bg-white px-2.5 py-1 text-xs focus:border-[#0F6A43] focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {drivers.map((d) => (
                      <option key={d.uid} value={d.uid}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-5 py-3.5 text-xs text-[#4E6056]">
                  {truck.activeTripId ? 'On active trip' : 'Idle at depot'}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => updateTruck(truck.id, { active: !truck.active })}
                    className="rounded border border-[#CBD6CF] px-2.5 py-1 text-xs font-semibold text-[#122019]"
                  >
                    {truck.active ? 'Active' : 'Inactive'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-6 rounded-xl border border-[#DDE4DF] bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-[#122019]">Trip history</h2>
        <div className="mt-3 divide-y divide-[#E6ECE8]">
          {trips.map((trip) => (
            <div key={trip.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <span className="font-mono text-xs font-semibold text-[#122019]">
                  {trip.truckNumber}
                </span>
                <span className="mx-2 text-xs text-[#9AA9A0]">·</span>
                <span className="text-sm text-[#122019]">{getAreaName(trip.areaId)}</span>
                <div className="text-xs text-[#4E6056]">
                  {trip.notifiedCount} citizens notified · Started {formatDateTime(trip.startedAt)}
                </div>
              </div>
              <TripStatusText status={trip.status} />
            </div>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
};
