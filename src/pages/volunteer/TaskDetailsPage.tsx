import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { KarachiMap } from '../../components/maps/KarachiMap';
import { SafeImage } from '../../components/shared/SafeImage';
import { ReportStatusText } from '../../components/shared/StatusText';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../lib/format';

export const TaskDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    reports,
    currentUser,
    getAreaName,
    claimReport,
    startTaskWork,
    notify,
  } = useApp();

  const task = reports.find((r) => r.id === id);

  if (!task) {
    return (
      <DashboardLayout section="VOLUNTEER" title="Task Not Found">
        <div className="rounded-xl border border-[#DDE4DF] bg-white p-8 text-center">
          <p className="text-sm text-[#4E6056]">This task could not be found.</p>
          <Link
            to="/volunteer/tasks"
            className="mt-4 inline-flex rounded-lg bg-[#0F6A43] px-4 py-2 text-xs font-semibold text-white"
          >
            Back to Available Tasks
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const isClaimedByMe = currentUser && task.claimedBy === currentUser.uid;

  const handleClaim = () => {
    if (!currentUser || currentUser.role !== 'VOLUNTEER') {
      notify('Only a Volunteer account can claim cleanup tasks.', 'error');
      return;
    }
    const res = claimReport(task.id);
    if (!res.ok) notify(res.error || 'Could not claim task', 'error');
  };

  return (
    <DashboardLayout
      section="VOLUNTEER"
      title={task.title}
      subtitle={`${task.id} · ${task.category} · ${getAreaName(task.areaId)}`}
      headerAction={
        <Link
          to="/volunteer/tasks"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD6CF] bg-white px-3 py-1.5 text-xs font-semibold text-[#122019] hover:border-[#0F6A43]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back
        </Link>
      }
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-[#DDE4DF] bg-white">
            <SafeImage
              src={task.imageURL}
              alt={task.title}
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ReportStatusText status={task.status} />
                <span className="text-xs text-[#4E6056]">
                  Reported {formatDateTime(task.createdAt)}
                </span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#3C4D43]">{task.description}</p>
              <div className="mt-4 flex items-center gap-1.5 text-xs text-[#4E6056]">
                <MapPin className="h-3.5 w-3.5 text-[#0F6A43]" aria-hidden="true" />
                {task.location.address || getAreaName(task.areaId)}
              </div>

              <div className="mt-6 flex flex-wrap gap-3 border-t border-[#E6ECE8] pt-4">
                {task.status === 'PENDING' && (
                  <button
                    type="button"
                    onClick={handleClaim}
                    className="rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
                  >
                    Claim This Task
                  </button>
                )}

                {task.status === 'CLAIMED' && isClaimedByMe && (
                  <>
                    <button
                      type="button"
                      onClick={() => startTaskWork(task.id)}
                      className="rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
                    >
                      Start Cleanup Work
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/volunteer/tasks/${task.id}/complete`)}
                      className="rounded-lg border border-[#CBD6CF] px-4 py-2.5 text-sm font-semibold text-[#122019] hover:border-[#0F6A43]"
                    >
                      Submit Completion
                    </button>
                  </>
                )}

                {task.status === 'IN_PROGRESS' && isClaimedByMe && (
                  <Link
                    to={`/volunteer/tasks/${task.id}/complete`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Complete Cleanup & Upload Evidence
                  </Link>
                )}

                {task.status === 'COMPLETED' && (
                  <Link
                    to={`/citizen/my-reports/${task.id}`}
                    className="text-sm font-semibold text-[#0F6A43] hover:underline"
                  >
                    View completed before/after report
                  </Link>
                )}
              </div>
            </div>
          </div>

          <section className="rounded-xl border border-[#DDE4DF] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#122019]">
              Volunteer safety instructions
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-[#3C4D43]">
              <li>• Wear thick gloves, closed shoes, and a cotton mask when handling mixed waste.</li>
              <li>• Separate dry recyclables from wet household waste whenever feasible.</li>
              <li>• Carry drinking water during warm hours and check nearby shade stops on the Heat & Safety map.</li>
              <li>• Capture a clear after-cleanup photo from the same angle before submitting.</li>
            </ul>
          </section>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[#DDE4DF] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#122019]">Pinned location</h2>
            <KarachiMap
              center={[task.location.lat, task.location.lng]}
              zoom={14}
              markers={[
                {
                  id: task.id,
                  lat: task.location.lat,
                  lng: task.location.lng,
                  title: task.title,
                  subtitle: task.location.address,
                  kind: 'report',
                },
              ]}
              className="mt-3 h-[300px] w-full"
            />
            <div className="mt-2 font-mono text-xs text-[#4E6056] tabular-nums">
              {task.location.lat.toFixed(5)}, {task.location.lng.toFixed(5)}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
