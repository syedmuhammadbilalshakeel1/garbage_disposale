import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  kind: 'report' | 'water' | 'shade' | 'selected' | 'truck' | 'stop' | 'end' | 'checkpoint';
  label?: string | number;
}

export interface MapPolylineItem {
  id: string;
  points: [number, number][];
  color?: string;
  weight?: number;
  dashed?: boolean;
}

interface KarachiMapProps {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarkerItem[];
  polylines?: MapPolylineItem[];
  fitToContent?: boolean;
  className?: string;
  interactive?: boolean;
  onSelectPosition?: (lat: number, lng: number) => void;
  selectedPosition?: { lat: number; lng: number } | null;
}

const PIN_COLOR: Record<MapMarkerItem['kind'], string> = {
  report: '#B45309',
  water: '#0369A1',
  shade: '#0F6A43',
  selected: '#122019',
  truck: '#0F6A43',
  stop: '#B45309',
  checkpoint: '#0369A1',
  end: '#122019',
};

function createPinIcon(kind: MapMarkerItem['kind'], label?: string | number) {
  const color = PIN_COLOR[kind];

  if (kind === 'truck') {
    return L.divIcon({
      className: 'saaf-karachi-truck-pin',
      html: `<div style="width:32px;height:32px;border-radius:10px;background:${color};border:2px solid white;display:flex;align-items:center;justify-content:center;color:white;font-size:11px;font-weight:700;box-shadow:0 3px 10px rgba(15,106,67,0.4);">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
          <path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
          <circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>
        </svg>
      </div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16],
    });
  }

  if (kind === 'end') {
    return L.divIcon({
      className: 'saaf-karachi-end-pin',
      html: `<div style="width:30px;height:30px;border-radius:8px;background:#122019;border:2px solid white;display:flex;align-items:center;justify-content:center;color:white;box-shadow:0 3px 10px rgba(18,32,25,0.35);">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
          <line x1="4" y1="22" x2="4" y2="15"/>
        </svg>
      </div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      popupAnchor: [0, -15],
    });
  }

  if ((kind === 'stop' || kind === 'checkpoint') && label !== undefined) {
    return L.divIcon({
      className: 'saaf-karachi-stop-pin',
      html: `<div style="width:28px;height:28px;border-radius:999px;background:${color};border:2px solid white;display:flex;align-items:center;justify-content:center;color:white;font-family:IBM Plex Mono,monospace;font-size:12px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,0.28);">${String(
        label
      )}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
    });
  }

  const size = kind === 'selected' ? 28 : 24;
  return L.divIcon({
    className: 'saaf-karachi-pin',
    html: `<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.28));">
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C7.58 2 4 5.58 4 10C4 15.25 12 22 12 22C12 22 20 15.25 20 10C20 5.58 16.42 2 12 2Z" fill="${color}" stroke="white" stroke-width="2"/>
        <circle cx="12" cy="10" r="3" fill="white"/>
      </svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 2],
  });
}

export const KarachiMap: React.FC<KarachiMapProps> = ({
  center = [24.8607, 67.0511],
  zoom = 12,
  markers = [],
  polylines = [],
  fitToContent = false,
  className = 'h-[360px] w-full',
  interactive = true,
  onSelectPosition,
  selectedPosition,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const clickHandlerRef = useRef(onSelectPosition);

  useEffect(() => {
    clickHandlerRef.current = onSelectPosition;
  }, [onSelectPosition]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: false,
      dragging: interactive,
      zoomControl: interactive,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (clickHandlerRef.current) {
        clickHandlerRef.current(
          Number(event.latlng.lat.toFixed(5)),
          Number(event.latlng.lng.toFixed(5))
        );
      }
    });

    mapRef.current = map;
    layerRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || fitToContent) return;
    map.setView(center, zoom, { animate: false });
  }, [center[0], center[1], zoom, fitToContent]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    group.clearLayers();

    const boundsPoints: [number, number][] = [];

    polylines.forEach((line) => {
      if (line.points.length < 2) return;
      L.polyline(line.points, {
        color: line.color ?? '#0F6A43',
        weight: line.weight ?? 4,
        opacity: 0.85,
        dashArray: line.dashed ? '6 8' : undefined,
      }).addTo(group);
      line.points.forEach((p) => boundsPoints.push(p));
    });

    markers.forEach((m) => {
      const marker = L.marker([m.lat, m.lng], {
        icon: createPinIcon(m.kind, m.label),
      });
      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '160px';
      const titleEl = document.createElement('div');
      titleEl.style.fontWeight = '600';
      titleEl.style.fontSize = '13px';
      titleEl.style.color = '#122019';
      titleEl.textContent = m.title;
      popupEl.appendChild(titleEl);
      if (m.subtitle) {
        const subEl = document.createElement('div');
        subEl.style.fontSize = '12px';
        subEl.style.color = '#4E6056';
        subEl.style.marginTop = '2px';
        subEl.textContent = m.subtitle;
        popupEl.appendChild(subEl);
      }
      marker.bindPopup(popupEl);
      marker.addTo(group);
      boundsPoints.push([m.lat, m.lng]);
    });

    if (selectedPosition) {
      const selectedMarker = L.marker([selectedPosition.lat, selectedPosition.lng], {
        icon: createPinIcon('selected'),
      });
      const el = document.createElement('div');
      el.style.fontSize = '12px';
      el.style.fontWeight = '600';
      el.textContent = `Pinned: ${selectedPosition.lat.toFixed(4)}, ${selectedPosition.lng.toFixed(4)}`;
      selectedMarker.bindPopup(el);
      selectedMarker.addTo(group);
      boundsPoints.push([selectedPosition.lat, selectedPosition.lng]);
    }

    if (fitToContent && boundsPoints.length > 0) {
      const bounds = L.latLngBounds(boundsPoints);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14, animate: false });
    }
  }, [markers, polylines, selectedPosition, fitToContent]);

  return (
    <div
      className={`overflow-hidden rounded-lg border border-[#DDE4DF] bg-[#E8EFEA] ${className}`}
      aria-label="Interactive map of Karachi"
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
};
