import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SafeImage } from '../../components/shared/SafeImage';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../data/constants';
import { readFileAsDataUrl } from '../../lib/format';
import { uploadImageToCloud } from '../../lib/storage';

export const CompleteCleanupPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { reports, settings, firebaseUser, completeTask } = useApp();

  const task = reports.find((r) => r.id === id);

  const [afterImageURL, setAfterImageURL] = useState(IMAGES.afterClean);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [completionNote, setCompletionNote] = useState('');
  const [error, setError] = useState('');

  if (!task) {
    return (
      <DashboardLayout section="VOLUNTEER" title="Task Not Found">
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-8 text-center">
          <Link to="/volunteer/my-tasks" className="text-sm font-semibold text-[#0F6A43]">
            Back to My Tasks
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPG, PNG, or WebP image.');
      return;
    }
    setError('');
    if (firebaseUser) {
      setUploadingImage(true);
      try {
        const uploaded = await uploadImageToCloud(file, 'cleanups');
        setAfterImageURL(uploaded.url);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not upload cleanup photo to Google Cloud Storage.'
        );
      } finally {
        setUploadingImage(false);
      }
      return;
    }
    try {
      const url = await readFileAsDataUrl(file);
      setAfterImageURL(url);
    } catch {
      setError('Could not read image file.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (completionNote.trim().length < 10) {
      setError('Please add a brief completion note describing what was cleared.');
      return;
    }
    const res = completeTask({
      reportId: task.id,
      afterImageURL,
      completionNote,
    });
    if (!res.ok) {
      setError(res.error || 'Could not submit completion.');
      return;
    }
    navigate('/volunteer/my-tasks');
  };

  return (
    <DashboardLayout
      section="VOLUNTEER"
      title="Submit Cleanup Evidence"
      subtitle={`Task: ${task.title}`}
    >
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-3xl space-y-6 rounded-xl border border-[#DDE4DF] bg-white p-6"
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
          >
            {error}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-semibold text-[#4E6056]">Before photo (citizen)</div>
            <SafeImage
              src={task.imageURL}
              alt="Before cleanup condition"
              className="aspect-[4/3] w-full rounded-lg border border-[#DDE4DF] object-cover"
            />
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-[#0F6A43]">After-cleanup photo</div>
            <SafeImage
              src={afterImageURL}
              alt="After cleanup evidence preview"
              className="aspect-[4/3] w-full rounded-lg border border-[#DDE4DF] object-cover"
            />
            <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#CBD6CF] bg-white px-3 py-1.5 text-xs font-semibold text-[#122019] hover:border-[#0F6A43]">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Replace After Photo
              <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" />
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="cleanup-note" className="block text-sm font-medium text-[#122019]">
            Completion note
          </label>
          <textarea
            id="cleanup-note"
            rows={4}
            required
            value={completionNote}
            onChange={(e) => setCompletionNote(e.target.value)}
            placeholder="Example: Collected 4 bags of plastic and household waste, swept sidewalk clear, and stacked bags for truck pickup."
            className="mt-1.5 w-full rounded-lg border border-[#CBD6CF] px-3.5 py-2.5 text-sm focus:border-[#0F6A43] focus:outline-none"
          />
        </div>

        <p className="text-xs text-[#4E6056]">
          Workflow mode:{' '}
          {settings.requireAdminVerification
            ? 'Submissions are sent for Admin verification before being marked Completed.'
            : 'Submissions immediately mark the report as Completed and display evidence to the citizen.'}
        </p>

        <div className="flex items-center gap-3 border-t border-[#E6ECE8] pt-4">
          <button
            type="submit"
            disabled={uploadingImage}
            className="rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234] disabled:opacity-60"
          >
            {uploadingImage ? 'Uploading Photo...' : 'Submit Completion Evidence'}
          </button>
          <Link
            to={`/volunteer/tasks/${task.id}`}
            className="rounded-lg border border-[#CBD6CF] px-4 py-2.5 text-sm font-medium text-[#3C4D43] hover:bg-[#F3F6F4]"
          >
            Cancel
          </Link>
        </div>
      </form>
    </DashboardLayout>
  );
};
