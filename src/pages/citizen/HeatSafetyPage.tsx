import React, { useMemo, useState } from 'react';
import { Droplets, ShieldCheck, ThermometerSun, Trees, Wind } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { KarachiMap, MapMarkerItem } from '../../components/maps/KarachiMap';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../lib/format';
import { LocationType } from '../../types';

export const HeatSafetyPage: React.FC = () => {
  const { heatInfo, locations, getAreaName } = useApp();
  const [filter, setFilter] = useState<'ALL' | LocationType>('ALL');

  const visibleLocations = useMemo(
    () =>
      locations.filter((loc) => loc.active && (filter === 'ALL' || loc.type === filter)),
    [locations, filter]
  );

  const markers: MapMarkerItem[] = visibleLocations.map((loc) => ({
    id: loc.id,
    lat: loc.location.lat,
    lng: loc.location.lng,
    title: loc.name,
    subtitle: `${loc.type === 'WATER' ? 'Drinking Water' : 'Shade Shelter'} · ${loc.hours}`,
    kind: loc.type === 'WATER' ? 'water' : 'shade',
  }));

  return (
    <DashboardLayout
      section="CITIZEN"
      title="Heat & Safety"
      subtitle={`Source: ${heatInfo.provider} · Updated ${formatDateTime(heatInfo.updatedAt)}`}
    >
      {/* Temperature & Metrics Strip */}
      <div className="grid gap-4 rounded-xl border border-[#DDE4DF] bg-white p-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
            <ThermometerSun className="h-4 w-4" aria-hidden="true" />
            Advisory level: {heatInfo.advisoryLevel}
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="font-mono text-5xl font-medium text-[#122019] tabular-nums">
              {heatInfo.temperatureC}°C
            </span>
            <span className="text-sm text-[#4E6056]">
              Feels like <strong className="text-[#122019]">{heatInfo.feelsLikeC}°C</strong>
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#4E6056]">{heatInfo.advisorySummary}</p>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-[#E6ECE8] pt-4 md:col-span-7 md:border-t-0 md:border-l md:pt-0 md:pl-6">
          <div>
            <div className="text-xs text-[#4E6056]">Humidity</div>
            <div className="mt-1 font-mono text-xl font-medium text-[#122019] tabular-nums">
              {heatInfo.humidityPct}%
            </div>
          </div>
          <div>
            <div className="text-xs text-[#4E6056]">UV Index</div>
            <div className="mt-1 font-mono text-xl font-medium text-[#122019] tabular-nums">
              {heatInfo.uvIndex}
            </div>
          </div>
          <div>
            <div className="inline-flex items-center gap-1 text-xs text-[#4E6056]">
              <Wind className="h-3.5 w-3.5" aria-hidden="true" /> Wind
            </div>
            <div className="mt-1 font-mono text-xl font-medium text-[#122019] tabular-nums">
              {heatInfo.windKph} km/h
            </div>
          </div>

          <div className="col-span-3 border-t border-[#E6ECE8] pt-3">
            <div className="mb-2 text-xs font-medium text-[#4E6056]">Today&apos;s heat outlook</div>
            <div className="grid grid-cols-5 gap-2 text-center">
              {heatInfo.hourlyForecast.map((h) => (
                <div key={h.hour} className="rounded-lg bg-[#F3F6F4] py-2">
                  <div className="font-mono text-[11px] text-[#4E6056]">{h.hour}</div>
                  <div className="mt-0.5 font-mono text-sm font-medium text-[#122019] tabular-nums">
                    {h.tempC}°
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Map & List */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#122019]">
              Water & shade stations map
            </h2>
            <div className="flex gap-1 rounded-lg bg-[#EAEFE9] p-1">
              {[
                { key: 'ALL', label: 'All' },
                { key: 'WATER', label: 'Water' },
                { key: 'SHADE', label: 'Shade' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFilter(opt.key as 'ALL' | LocationType)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    filter === opt.key
                      ? 'bg-white text-[#122019] shadow-sm'
                      : 'text-[#4E6056] hover:text-[#122019]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <KarachiMap markers={markers} zoom={11} className="h-[380px] w-full" />
          <div className="mt-3 flex flex-wrap gap-5 text-xs text-[#4E6056]">
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
              Water kiosk / sabeel
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Trees className="h-3.5 w-3.5 text-[#0F6A43]" aria-hidden="true" />
              Public shade shelter
            </span>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-[#DDE4DF] bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#122019]">
              <ShieldCheck className="h-4 w-4 text-[#0F6A43]" aria-hidden="true" />
              Safety guidance
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#3C4D43]">
              {heatInfo.guidance.map((tip) => (
                <li key={tip} className="border-b border-[#E6ECE8] pb-2.5 last:border-b-0 last:pb-0">
                  {tip}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-[#DDE4DF] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#122019]">
              Mapped stations ({visibleLocations.length})
            </h2>
            <div className="mt-3 max-h-[280px] divide-y divide-[#E6ECE8] overflow-y-auto pr-1">
              {visibleLocations.map((loc) => (
                <div key={loc.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#122019]">{loc.name}</span>
                    <span
                      className={`text-xs font-semibold ${
                        loc.type === 'WATER' ? 'text-[#0369A1]' : 'text-[#0F6A43]'
                      }`}
                    >
                      {loc.type === 'WATER' ? 'Water' : 'Shade'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#4E6056]">
                    {getAreaName(loc.areaId)} · {loc.hours}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4E6056]">{loc.description}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
};
