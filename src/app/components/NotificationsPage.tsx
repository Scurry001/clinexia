import { Bell, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import { useState, useEffect } from 'react';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await fetch('/api/doctor/notifications');
        const data = await response.json();
        setNotifications(data);
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((notif) =>
        notif.id === id ? { ...notif, read: true } : notif
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) =>
      prev.map((notif) => ({ ...notif, read: true }))
    );
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'alert':
        return <AlertTriangle className="w-5 h-5" />;
      case 'update':
        return <Info className="w-5 h-5" />;
      case 'system':
        return <Bell className="w-5 h-5" />;
      default:
        return <Bell className="w-5 h-5" />;
    }
  };

  const getIconColor = (type: string) => {
    switch (type) {
      case 'alert':
        return 'bg-red-100 text-red-500';
      case 'update':
        return 'bg-blue-100 text-blue-500';
      case 'system':
        return 'bg-gray-100 text-gray-500';
      default:
        return 'bg-gray-100 text-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[#0F172A] mb-2">
            Notifications
          </h1>
          <p className="text-[#64748B]">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
              : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="flex items-center gap-2 px-4 py-2 bg-[#DCFCE7] text-[#22C55E] rounded-xl hover:bg-[#22C55E] hover:text-white transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            Mark all as read
          </button>
        )}
      </div>

      {/* Notifications list */}
      <div className="space-y-3">
        {notifications.map((notification) => (
          <div
            key={notification.id}
            onClick={() => markAsRead(notification.id)}
            className={`bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border transition-all cursor-pointer ${notification.read
                ? 'border-gray-100 opacity-75'
                : 'border-[#22C55E] border-l-4'
              }`}
          >
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${getIconColor(
                  notification.type
                )}`}
              >
                {getIcon(notification.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h3 className="font-semibold text-[#0F172A]">
                    {notification.title}
                  </h3>
                  {!notification.read && (
                    <span className="w-2 h-2 bg-[#22C55E] rounded-full flex-shrink-0 mt-1.5"></span>
                  )}
                </div>
                <p className="text-sm text-[#64748B] mb-3">
                  {notification.message}
                </p>
                <div className="flex items-center gap-4 text-xs text-[#64748B]">
                  <span>
                    {new Date(notification.timestamp).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span>•</span>
                  <span>
                    {new Date(notification.timestamp).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <span>•</span>
                  <span className="capitalize">{notification.type}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {notifications.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl lg:rounded-2xl">
          <Bell className="w-12 h-12 text-[#64748B] mx-auto mb-4" />
          <p className="text-[#64748B]">No notifications yet.</p>
        </div>
      )}
    </div>
  );
}
