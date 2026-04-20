import React, { useEffect, useState } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import UserChatbot from '../chatbot/UserChatbot';
import DoctorChatbot from '../chatbot/DoctorChatbot';
import FloatingBackground from '../ui/FloatingBackground';
import { api } from '../../services/api';
import { useLocation } from 'react-router-dom';

const Layout = ({ children }) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const user = api.auth.getCurrentUser();
  const location = useLocation();

  useEffect(() => {
    if (!user) return;

    window.history.pushState({ noBackExitsApp: true }, '', window.location.href);

    const handlePopState = () => {
      window.history.pushState({ noBackExitsApp: true }, '', window.location.href);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [location.pathname, user]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar toggleSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)} />
      
      <div style={{ display: 'flex', flex: 1, position: 'relative', zIndex: 1 }}>
        <div className={`sidebar-container ${isMobileSidebarOpen ? 'open' : ''}`}>
          <Sidebar 
            isCollapsed={isSidebarCollapsed} 
            toggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
          />
        </div>

        {isMobileSidebarOpen && (
          <button
            className="sidebar-scrim"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-label="Close navigation"
          />
        )}

        <main className="app-main">
          <div className="container">
            {children}
          </div>
        </main>
      </div>

      {user?.role === 'doctor' && <DoctorChatbot />}
      {user?.role === 'patient' && <UserChatbot />}
      <FloatingBackground />

      <style>{`
        .sidebar-container {
          position: sticky;
          top: 64px;
          height: calc(100vh - 64px);
          z-index: 50;
        }

        @media (max-width: 768px) {
          .sidebar-container {
            position: fixed;
            left: -260px;
            transition: left 0.3s ease;
          }
          .sidebar-container.open {
            left: 0;
          }
          .sidebar-scrim {
            position: fixed;
            inset: 64px 0 0 0;
            background: rgba(2, 6, 23, 0.35);
            z-index: 40;
          }
        }
      `}</style>
    </div>
  );
};

export default Layout;
