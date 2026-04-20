import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  Settings, 
  MessageSquare, 
  ChevronLeft, 
  ChevronRight,
  Search,
  ShieldCheck,
  Activity,
  LifeBuoy
} from 'lucide-react';
import { api } from '../../services/api';

const Sidebar = ({ isCollapsed, toggleCollapse }) => {
  const user = api.auth.getCurrentUser();
  const role = user?.role || 'patient';

  const menuItems = {
    admin: [
      { icon: <ShieldCheck size={20} />, label: 'Admin Panel', path: '/admin' },
      { icon: <Users size={20} />, label: 'Users', path: '/admin/users' },
      { icon: <Activity size={20} />, label: 'Audit Center', path: '/admin/audit' },
      { icon: <LifeBuoy size={20} />, label: 'Support', path: '/admin/support' },
      { icon: <Settings size={20} />, label: 'Settings', path: '/admin/settings' },
    ],
    doctor: [
      { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/doctor' },
      { icon: <Calendar size={20} />, label: 'Appointments', path: '/doctor/appointments' },
      { icon: <Users size={20} />, label: 'My Patients', path: '/doctor/patients' },
      { icon: <Settings size={20} />, label: 'Settings', path: '/doctor/settings' },
    ],
    patient: [
      { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/patient' },
      { icon: <Search size={20} />, label: 'Find Doctors', path: '/patient/doctors' },
      { icon: <Calendar size={20} />, label: 'My Bookings', path: '/patient/appointments' },
      { icon: <MessageSquare size={20} />, label: 'AI Assistant', path: '/patient/assistant' },
      { icon: <Settings size={20} />, label: 'Settings', path: '/patient/settings' },
    ]
  }[role] || [];

  return (
    <aside className={`glass app-sidebar ${isCollapsed ? 'app-sidebar-collapsed' : ''}`}>
      <button 
        onClick={toggleCollapse}
        className="btn-ghost sidebar-collapse-button"
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>

      <div className="sidebar-nav">
        {menuItems.map((item, index) => (
          <NavLink
            key={`${item.path}-${index}`}
            to={item.path}
            end={item.path === '/admin' || item.path === '/doctor' || item.path === '/patient'}
            className={({ isActive }) => `btn sidebar-nav-link ${isActive ? 'btn-primary' : 'btn-ghost'}`}
          >
            {item.icon}
            {!isCollapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </div>

      <div className={`sidebar-help-shell ${isCollapsed ? 'sidebar-help-shell-collapsed' : ''}`}>
        {!isCollapsed && (
          <div className="card sidebar-help-card">
            <p className="sidebar-help-title">Need Help?</p>
            <p className="sidebar-help-copy">Contact our support team for any queries.</p>
            <div className="filter-row sidebar-help-actions">
              <Link to="/about" className="btn btn-ghost sidebar-help-link">About Us</Link>
              <Link to="/contact" className="btn btn-primary sidebar-help-link">Contact</Link>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
