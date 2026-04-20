import React, { useEffect, useMemo, useState } from 'react';
import { Activity, BellRing, Calendar, LifeBuoy, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui';
import { api } from '../../services/api';

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [failedLogins, setFailedLogins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.auth.getUsers(),
      api.appointments.getAll(),
      api.support.getAll(),
      api.admin.getFailedLoginAttempts()
    ])
      .then(([userData, appointmentData, ticketData, failedLoginData]) => {
        setUsers(userData);
        setAppointments(appointmentData);
        setTickets(ticketData);
        setFailedLogins(failedLoginData);
      })
      .catch((error) => setStatus(error.message || 'Unable to load admin analytics.'))
      .finally(() => setLoading(false));
  }, []);

  const pendingDoctors = useMemo(() => users.filter((user) => user.role === 'doctor' && user.status === 'pending'), [users]);

  const stats = useMemo(() => ([
    { label: 'Total Users', value: users.length, icon: <Users size={22} />, color: 'var(--accent-primary)', path: '/admin/users' },
    { label: 'Doctors', value: users.filter((user) => user.role === 'doctor').length, icon: <UserCheck size={22} />, color: 'var(--success)', path: '/admin/users' },
    { label: 'Appointments', value: appointments.length, icon: <Calendar size={22} />, color: 'var(--warning)', path: '/admin/audit' },
    { label: 'Failed Logins', value: failedLogins.length, icon: <BellRing size={22} />, color: 'var(--danger)', path: '/admin/settings' }
  ]), [appointments.length, failedLogins.length, users]);

  const appointmentStatusData = useMemo(() => {
    const grouped = appointments.reduce((accumulator, appointment) => {
      accumulator[appointment.status] = (accumulator[appointment.status] || 0) + 1;
      return accumulator;
    }, {});
    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [appointments]);

  const roleData = useMemo(() => {
    const grouped = users.reduce((accumulator, user) => {
      accumulator[user.role] = (accumulator[user.role] || 0) + 1;
      return accumulator;
    }, {});
    return Object.entries(grouped).map(([name, count]) => ({ name, count }));
  }, [users]);

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Admin Control</p>
          <h1>Platform Analytics</h1>
          <p>Track user growth, appointment flow, pending doctor approvals, and suspicious login activity from live Supabase data.</p>
        </div>
        <div className="secure-badge">
          <ShieldCheck size={18} />
          Role based access active
        </div>
      </header>

      {status && <p className="form-error">{status}</p>}

      <div className="dashboard-grid dashboard-grid-4">
        {stats.map((stat) => (
          <button
            key={stat.label}
            type="button"
            className="card stat-card stat-card-button"
            onClick={() => navigate(stat.path)}
            aria-label={`Open ${stat.label}`}
          >
            <div className="stat-icon" style={{ color: stat.color }}>
              {stat.icon}
            </div>
            <p>{stat.label}</p>
            <h3>{stat.value}</h3>
          </button>
        ))}
      </div>

      {loading ? (
        <Card>Loading admin analytics...</Card>
      ) : (
        <div className="settings-grid">
          <Card style={{ height: '360px' }}>
            <h2 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Appointments by Status</h2>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={appointmentStatusData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-tertiary)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                <Bar dataKey="value" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card style={{ height: '360px' }}>
            <h2 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Accounts by Role</h2>
            <ResponsiveContainer width="100%" height="85%">
              <PieChart>
                <Pie data={roleData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={110} fill="var(--accent-primary)" label />
                <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}

      <div className="settings-grid">
        <Card>
          <h2 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Notification Center</h2>
          <div className="mini-list">
            {pendingDoctors.length ? pendingDoctors.slice(0, 5).map((user) => (
              <button
                key={user.id}
                type="button"
                className="mini-list-item"
                style={{ width: '100%', border: 'none', textAlign: 'left', cursor: 'pointer' }}
                onClick={() => navigate('/admin/users')}
              >
                <div>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
                <span>Doctor approval pending</span>
              </button>
            )) : <div className="notification-empty">No pending doctor approvals.</div>}
          </div>
        </Card>

        <Card>
          <h2 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Failed Login Monitoring</h2>
          <div className="mini-list">
            {failedLogins.length ? failedLogins.slice(0, 5).map((attempt) => (
              <div key={attempt.id} className="mini-list-item">
                <div>
                  <strong>{attempt.email || 'Unknown email'}</strong>
                  <span>{attempt.failure_reason || 'Login failed'}</span>
                </div>
                <span>{new Date(attempt.created_at).toLocaleString()}</span>
              </div>
            )) : <div className="notification-empty">No failed logins recorded.</div>}
          </div>
        </Card>
      </div>

      <div className="settings-grid">
        <Card>
          <h2 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Open Support Requests</h2>
          <div className="mini-list">
            {tickets.length ? tickets.slice(0, 5).map((ticket) => (
              <button
                key={ticket.id}
                type="button"
                className="mini-list-item"
                style={{ width: '100%', border: 'none', textAlign: 'left', cursor: 'pointer' }}
                onClick={() => navigate('/admin/support')}
              >
                <div>
                  <strong>{ticket.subject}</strong>
                  <span>{ticket.userName}</span>
                </div>
                <span>{ticket.status}</span>
              </button>
            )) : <div className="notification-empty">No support requests yet.</div>}
          </div>
        </Card>

        <Card>
          <h2 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Recent Platform Activity</h2>
          <div className="mini-list">
            <div className="mini-list-item">
              <div>
                <strong>{pendingDoctors.length} doctors need review</strong>
                <span>Open User Access to approve or convert accounts.</span>
              </div>
              <Activity size={18} />
            </div>
            <div className="mini-list-item">
              <div>
                <strong>{tickets.filter((ticket) => ticket.status === 'open').length} support tickets are open</strong>
                <span>Follow up from the Support page.</span>
              </div>
              <LifeBuoy size={18} />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
