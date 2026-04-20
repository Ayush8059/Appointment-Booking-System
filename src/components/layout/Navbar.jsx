import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { api } from '../../services/api';

const Navbar = ({ toggleSidebar }) => {
  const { isDarkMode, toggleTheme } = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(api.notifications.getPermissionStatus());
  const seenNotificationIds = useRef(new Set());
  const user = api.auth.getCurrentUser();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user) return;
    let mounted = true;

    const refreshNotifications = async (showBrowserAlert = false) => {
      try {
        const nextNotifications = await api.notifications.getForUser(user);
        if (!mounted) return;

        setNotifications(nextNotifications);
        await api.notifications.syncBrowserReminders(user);

        if (showBrowserAlert && permissionStatus === 'granted') {
          nextNotifications
            .filter((notification) => !notification.read && !seenNotificationIds.current.has(notification.id))
            .forEach((notification) => {
              new Notification(notification.title, { body: notification.message });
            });
        }

        nextNotifications.forEach((notification) => {
          seenNotificationIds.current.add(notification.id);
        });
      } catch (error) {
        console.error(error);
      }
    };

    refreshNotifications(false);
    const intervalId = window.setInterval(() => refreshNotifications(true), 30000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refreshNotifications(true);
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [location.pathname, permissionStatus, user]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications]
  );

  const handleLogout = async () => {
    await api.auth.logout();
    navigate('/login/patient', { replace: true });
  };

  const handleNotificationClick = async (notification) => {
    await api.notifications.markAsRead(notification.id);
    setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, read: true } : item));
    setIsNotificationOpen(false);
    navigate(notification.href);
  };

  const handleReadAll = async () => {
    const ids = notifications.map((notification) => notification.id);
    await api.notifications.markAllAsRead(ids);
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
  };

  const enableNotifications = async () => {
    try {
      const result = await api.notifications.requestPermission();
      setPermissionStatus(result);
      if (result === 'granted' && user) {
        await api.notifications.syncBrowserReminders(user);
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <nav className="glass app-navbar">
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="btn-ghost"
          id="sidebar-toggle"
          aria-label="Toggle navigation"
        >
          <Menu size={22} />
        </button>
        <h2 className="brand-title">MedCare</h2>
      </div>

      <div className="nav-actions">
        <button onClick={toggleTheme} className="btn-ghost nav-icon-button" aria-label="Toggle theme">
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        <div className="notification-shell">
          <button
            className="btn-ghost nav-icon-button notification-button"
            aria-label="Notifications"
            onClick={() => setIsNotificationOpen((current) => !current)}
          >
            <Bell size={20} />
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>

          {isNotificationOpen && (
            <div className="notification-dropdown">
              <div className="notification-header">
                <div>
                  <strong>Notifications</strong>
                  <p>{unreadCount} unread</p>
                </div>
                {permissionStatus !== 'granted' ? (
                  <button className="btn-ghost notification-read-all" onClick={enableNotifications}>
                    Enable browser alerts
                  </button>
                ) : notifications.length > 0 && (
                  <button className="btn-ghost notification-read-all" onClick={handleReadAll}>
                    Mark all read
                  </button>
                )}
              </div>

              <div className="notification-list">
                {notifications.length ? notifications.map((notification) => (
                  <button
                    key={notification.id}
                    className={`notification-item ${notification.read ? 'notification-item-read' : ''}`}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className="notification-dot" />
                    <div>
                      <strong>{notification.title}</strong>
                      <p>{notification.message}</p>
                    </div>
                  </button>
                )) : (
                  <div className="notification-empty">No new notifications right now.</div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="nav-profile">
          <div className="nav-profile-text">
            <span>{user?.name || 'Guest'}</span>
            <small>{user?.role || 'User'}</small>
          </div>
          <button onClick={handleLogout} className="btn-ghost nav-icon-button danger-button" aria-label="Logout">
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
