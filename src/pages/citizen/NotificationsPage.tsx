import React from 'react';
import { Bell, CheckCheck, Truck, AlertTriangle } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../lib/format';

export const NotificationsPage: React.FC = () => {
  const {
    currentUser,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    updateOwnProfile,
    getAreaName,
  } = useApp();

  const myAlerts = (
    currentUser?.role === 'CITIZEN'
      ? notifications.filter((n) => n.userId === currentUser.uid)
      : notifications
  ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const unreadCount = myAlerts.filter((n) => !n.read).length;

  return (
    <DashboardLayout
      section="CITIZEN"
      title="Truck Alert Notifications"
      subtitle={
        currentUser
          ? `Showing alerts for ${getAreaName(currentUser.areaId)} · ${unreadCount} unread`
          : 'Advance notifications sent when garbage trucks depart for your area.'
      }
      headerAction={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD6CF] bg-white px-3 py-1.5 text-xs font-semibold text-[#122019] hover:border-[#0F6A43]"
          >
            <CheckCheck className="h-3.5 w-3.5 text-[#0F6A43]" aria-hidden="true" />
            Mark all read
          </button>
        ) : undefined
      }
    >
      {/* Push Notification Preference */}
      {currentUser && (
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-[#DDE4DF] bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-semibold text-[#122019]">
              Push notifications for {getAreaName(currentUser.areaId)}
            </h2>
            <p className="mt-0.5 text-xs text-[#4E6056]">
              Even if browser push alerts are turned off or blocked, every truck alert still appears
              in this list.
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateOwnProfile({ alertsEnabled: !currentUser.alertsEnabled })}
            className={`shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              currentUser.alertsEnabled
                ? 'bg-[#0F6A43] text-white hover:bg-[#0B5234]'
                : 'border border-[#CBD6CF] bg-[#F3F6F4] text-[#3C4D43] hover:bg-[#E6ECE8]'
            }`}
          >
            {currentUser.alertsEnabled ? 'Push Alerts: On' : 'Push Alerts: Off'}
          </button>
        </div>
      )}

      {/* Alerts List */}
      <div className="overflow-hidden rounded-xl border border-[#DDE4DF] bg-white">
        {myAlerts.length === 0 ? (
          <div className="p-10 text-center">
            <Bell className="mx-auto h-6 w-6 text-[#9AA9A0]" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-[#122019]">No truck alerts yet</p>
            <p className="mt-1 text-xs text-[#4E6056]">
              Switch to the Driver Portal and tap Start Trip to see a live alert appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E6ECE8]">
            {myAlerts.map((alert) => {
              const isCancel = alert.type === 'TRIP_CANCELLED';
              return (
                <li
                  key={alert.id}
                  className={`flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center ${
                    !alert.read ? 'bg-[#F4FAF6]' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        isCancel
                          ? 'bg-[#FEF2F2] text-[#B91C1C]'
                          : 'bg-[#EAF3EE] text-[#0F6A43]'
                      }`}
                    >
                      {isCancel ? (
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Truck className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4E6056]">
                        <span className="font-semibold text-[#122019]">
                          {isCancel ? 'Trip Cancelled' : 'Truck On The Way'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateTime(alert.createdAt)}</span>
                        {!alert.read && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0F6A43]">Unread</span>
                          </>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-[#122019]">{alert.message}</p>
                    </div>
                  </div>
                  {!alert.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(alert.id)}
                      className="shrink-0 self-start text-xs font-semibold text-[#0F6A43] hover:underline sm:self-center"
                    >
                      Mark read
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DashboardLayout>
  );
};
