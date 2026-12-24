import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, LocateFixed, Upload } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { KarachiMap } from '../../components/maps/KarachiMap';
import { SafeImage } from '../../components/shared/SafeImage';
import { useApp } from '../../context/AppContext';
import { IMAGES, KARACHI_AREA_PRESETS } from '../../data/constants';
import { readFileAsDataUrl } from '../../lib/format';
import { uploadImageToCloud } from '../../lib/storage';
import { findNearestDriver } from '../../lib/geo';
import { ReportCategory } from '../../types';

const CATEGORIES: ReportCategory[] = [
  'Overflowing Bin',
  'Roadside Waste Pile',
  'Plastic & Litter',
  'Construction Debris',
  'Blocked Drain',
  'Market Waste',
];

export const ReportGarbagePage: React.FC = () => {
  const { areas, users, trucks, currentUser, firebaseUser, createReport, notify } = useApp();
  const navigate = useNavigate();

  const availableAreas = areas.length > 0 ? areas : KARACHI_AREA_PRESETS;
  const initialArea =
    availableAreas.find((a) => a.id === currentUser?.areaId) ?? availableAreas[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReportCategory>('Overflowing Bin');
  const [areaId, setAreaId] = useState(initialArea?.id || '');
  const [address, setAddress] = useState('');
  const [pin, setPin] = useState<{ lat: number; lng: number }>({
    lat: initialArea?.center.lat ?? 24.8607,
    lng: initialArea?.center.lng ?? 67.0511,
  });
  const [imageURL, setImageURL] = useState<string>(IMAGES.wastePile);
  const [imageName, setImageName] = useState('Sample street photo (replace with upload)');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');
  const [error, setError] = useState('');

  const nearestMatch = findNearestDriver(pin, users);
  const nearestTruck = nearestMatch
    ? trucks.find((t) => t.driverId === nearestMatch.driver.uid)
    : undefined;

  const handleAreaChange = (nextAreaId: string) => {
    setAreaId(nextAreaId);
    const area = availableAreas.find((a) => a.id === nextAreaId);
    if (area) setPin({ lat: area.center.lat, lng: area.center.lng });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    setError('');
    if (firebaseUser) {
      setUploadingImage(true);
      try {
        const uploaded = await uploadImageToCloud(file, 'reports');
        setImageURL(uploaded.url);
        setImageName(
          `${file.name} (uploaded to ${uploaded.provider === 'gcs' ? 'Google Cloud Storage' : 'Firebase Storage'})`
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not upload image to Google Cloud Storage.'
        );
      } finally {
        setUploadingImage(false);
      }
      return;
    }
    try {
      const url = await readFileAsDataUrl(file);
      setImageURL(url);
      setImageName(`${file.name} (preview only — sign in with Google for cloud upload)`);
    } catch {
      setError('Could not read the selected image.');
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Geolocation is unavailable in this browser. Click on the map to pin manually.');
      return;
    }
    setGeoMessage('Requesting location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPin({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGeoMessage('Location captured from your device.');
      },
      () => {
        setGeoMessage(
          'Location permission denied. You can click directly on the Karachi map or enter the street address below.'
        );
      },
      { timeout: 6000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 5) {
      setError('Please enter a brief, clear title (at least 5 characters).');
      return;
    }
    if (description.trim().length < 12) {
      setError('Please describe the garbage issue so volunteers know what to bring.');
      return;
    }
    const created = createReport({
      title,
      description,
      category,
      imageURL,
      areaId,
      location: {
        lat: pin.lat,
        lng: pin.lng,
        address: address.trim() || `${availableAreas.find((a) => a.id === areaId)?.name ?? 'Karachi'}`,
      },
    });
    if (created) {
      notify(`Report ${created.id} logged successfully`);
      navigate(`/citizen/my-reports/${created.id}`);
    }
  };

  return (
    <DashboardLayout
      section="CITIZEN"
      title="Report Garbage"
      subtitle="Upload a street photo, describe the waste issue, and pin the exact location on the map."
    >
      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        {/* Form Inputs */}
        <div className="space-y-5 rounded-xl border border-[#DDE4DF] bg-white p-6 lg:col-span-7">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="report-title" className="block text-sm font-medium text-[#122019]">
              Report title
            </label>
            <input
              id="report-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Overflowing bin outside Street 12 mosque"
              className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="report-cat" className="block text-sm font-medium text-[#122019]">
                Waste category
              </label>
              <select
                id="report-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ReportCategory)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] bg-white px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="report-area" className="block text-sm font-medium text-[#122019]">
                Karachi area
              </label>
              <select
                id="report-area"
                value={areaId}
                onChange={(e) => handleAreaChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] bg-white px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
              >
                {availableAreas
                  .filter((a) => a.active)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="report-desc" className="block text-sm font-medium text-[#122019]">
              Description
            </label>
            <textarea
              id="report-desc"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Estimate how many bags or how large the pile is, and note any nearby landmark."
              className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="report-address" className="block text-sm font-medium text-[#122019]">
              Street address / landmark
            </label>
            <input
              id="report-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, block, or nearest landmark"
              className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#122019]">Photo evidence</span>
            <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center">
              <SafeImage
                src={imageURL}
                alt="Preview of uploaded garbage report"
                className="h-28 w-40 shrink-0 rounded-lg border border-[#DDE4DF] object-cover"
              />
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#CBD6CF] bg-white px-3.5 py-2 text-xs font-semibold text-[#122019] hover:border-[#0F6A43] hover:text-[#0F6A43]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#CBD6CF] bg-white px-3.5 py-2 text-xs font-semibold text-[#122019] hover:border-[#0F6A43] hover:text-[#0F6A43]">
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Use Camera
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>
                <p className="text-xs text-[#4E6056]">{imageName}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-[#E6ECE8] pt-4">
            <button
              type="submit"
              disabled={uploadingImage}
              className="rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B5234] disabled:opacity-60"
            >
              {uploadingImage ? 'Uploading Image...' : 'Submit Report'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/citizen/my-reports')}
              className="rounded-lg border border-[#CBD6CF] px-4 py-2.5 text-sm font-medium text-[#3C4D43] hover:bg-[#F3F6F4]"
            >
              Cancel
            </button>
          </div>
        </div>

        {/* Interactive Map Pin Selector */}
        <div className="space-y-4 rounded-xl border border-[#DDE4DF] bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#122019]">
                Pin exact location
              </h2>
              <p className="text-xs text-[#4E6056]">
                Click anywhere on the map to adjust the marker.
              </p>
            </div>
            <button
              type="button"
              onClick={handleUseLocation}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#CBD6CF] px-3 py-1.5 text-xs font-semibold text-[#0F6A43] hover:bg-[#EAF3EE]"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              Use GPS
            </button>
          </div>

          {geoMessage && (
            <p className="rounded-lg bg-[#F3F6F4] px-3 py-2 text-xs text-[#3C4D43]">
              {geoMessage}
            </p>
          )}

          <KarachiMap
            center={[pin.lat, pin.lng]}
            zoom={13}
            selectedPosition={pin}
            onSelectPosition={(lat, lng) => setPin({ lat, lng })}
            className="h-[340px] w-full"
          />

          <div className="flex items-center justify-between border-t border-[#E6ECE8] pt-3 font-mono text-xs text-[#4E6056] tabular-nums">
            <span>Latitude: {pin.lat.toFixed(5)}</span>
            <span>Longitude: {pin.lng.toFixed(5)}</span>
          </div>

          {nearestMatch && (
            <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-3 text-xs text-[#166534]">
              <div className="font-semibold">Nearest garbage collector auto-match</div>
              <p className="mt-0.5">
                {nearestMatch.driver.name}
                {nearestTruck ? ` (${nearestTruck.truckNumber})` : ''} is{' '}
                <strong className="font-mono">{nearestMatch.km.toFixed(2)} km</strong> away and will
                receive this pickup on their route.
              </p>
            </div>
          )}
        </div>
      </form>
    </DashboardLayout>
  );
};
