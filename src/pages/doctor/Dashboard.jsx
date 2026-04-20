import React, { useCallback, useEffect, useState } from 'react';
import { Card, Button } from '../../components/ui';
import { api } from '../../services/api';
import { Users, Calendar, Clock, Check, X, TrendingUp, Video } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import SummaryCharts from './SummaryCharts';

const DoctorDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const user = api.auth.getCurrentUser();
  const navigate = useNavigate();

  const fetchAppointments = useCallback(async () => {
    try {
      const data = await api.appointments.getForDoctor(user.id);
      setAppointments(data);
    } catch (err) {
      setStatusMessage(err.message || 'Unable to load doctor dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const uniquePatients = new Set(appointments.map((appointment) => appointment.patientId)).size;
  const pendingCount = appointments.filter((appointment) => appointment.status === 'Pending').length;
  const criticalCount = appointments.filter((appointment) => appointment.severity === 'Critical').length;
  const nextConfirmedAppointment = appointments.find((appointment) => appointment.status === 'Upcoming') || appointments[0];

  const updateAppointmentStatus = async (appointmentId, nextStatus) => {
    try {
      await api.appointments.updateStatus(appointmentId, nextStatus);
      setStatusMessage(`Appointment updated to ${nextStatus}.`);
      await fetchAppointments();
    } catch (error) {
      setStatusMessage(error.message || 'Unable to update appointment status.');
    }
  };

  const stats = [
    { label: 'Total Patients', value: uniquePatients.toString(), icon: <Users size={24} />, color: 'var(--accent-primary)' },
    { label: 'Total Appointments', value: appointments.length.toString(), icon: <Calendar size={24} />, color: 'var(--success)' },
    { label: 'Upcoming Today', value: appointments.filter(a => a.status === 'Upcoming').length.toString(), icon: <Clock size={24} />, color: 'var(--warning)' },
    { label: 'Critical Cases', value: criticalCount.toString(), icon: <TrendingUp size={24} />, color: 'var(--danger)' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <header>
        <h1 style={{ fontSize: '1.875rem', marginBottom: '0.5rem' }}>Doctor Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Welcome, {user.name}. Here is an overview of your practice.</p>
      </header>

      {statusMessage && <p className="form-error">{statusMessage}</p>}

      <div className="grid grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <Card key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ color: stat.color, background: 'var(--accent-soft)', width: '40px', height: '40px', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {stat.icon}
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>{stat.label}</p>
            <h3 style={{ fontSize: '1.5rem' }}>{stat.value}</h3>
          </Card>
        ))}
      </div>

      <SummaryCharts appointments={appointments} />

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: '2rem' }}>
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Recent Appointment Requests</h2>
            <Link to="/doctor/appointments" style={{ fontSize: '0.875rem', color: 'var(--accent-primary)', fontWeight: 600, textDecoration: 'none' }}>Manage All</Link>
          </div>

          {loading ? (
            <p>Loading...</p>
          ) : (
            <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ background: 'var(--bg-tertiary)' }}>
                  <tr>
                    <th style={{ padding: '1rem', fontSize: '0.875rem' }}>Patient Name</th>
                    <th style={{ padding: '1rem', fontSize: '0.875rem' }}>Date & Time</th>
                    <th style={{ padding: '1rem', fontSize: '0.875rem' }}>Type</th>
                    <th style={{ padding: '1rem', fontSize: '0.875rem' }}>Status</th>
                    <th style={{ padding: '1rem', fontSize: '0.875rem', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map(apt => (
                    <tr key={apt.id} style={{ borderTop: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 600 }}>{apt.patientName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>ID: #{apt.patientId}</div>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div>{apt.date}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{apt.time}</div>
                      </td>
                      <td style={{ padding: '1rem' }}>{apt.type}</td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{ 
                          background: apt.status === 'Upcoming' ? 'var(--accent-soft)' : 'var(--bg-tertiary)',
                          color: apt.status === 'Upcoming' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: 600
                        }}>
                          {apt.status}
                        </span>
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                          <button
                            className="btn-ghost"
                            style={{ color: 'var(--success)', padding: '4px' }}
                            onClick={() => updateAppointmentStatus(apt.id, 'Upcoming')}
                            aria-label={`Accept appointment for ${apt.patientName}`}
                          >
                            <Check size={20} />
                          </button>
                          <button
                            className="btn-ghost"
                            style={{ color: 'var(--danger)', padding: '4px' }}
                            onClick={() => updateAppointmentStatus(apt.id, 'Cancelled')}
                            aria-label={`Reject appointment for ${apt.patientName}`}
                          >
                            <X size={20} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {appointments.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>No appointment requests found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Quick Actions</h2>
          
          <Card style={{ background: 'var(--accent-primary)', color: 'white', border: 'none' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.2)', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Video size={20} />
              </div>
              <div>
                <h4 style={{ fontSize: '1rem' }}>Join Next Meeting</h4>
                <p style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '4px' }}>
                  {nextConfirmedAppointment ? `Next patient: ${nextConfirmedAppointment.patientName} at ${nextConfirmedAppointment.time}` : 'No appointment is scheduled yet.'}
                </p>
              </div>
              <Button
                style={{ background: 'white', color: 'var(--accent-primary)', width: '100%' }}
                onClick={() => navigate('/doctor/appointments')}
              >
                Enter Room
              </Button>
            </div>
          </Card>

          <Card style={{ padding: '1.25rem' }}>
            <h4 style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>System Alerts</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--warning)', marginTop: '6px' }}></div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>You have {pendingCount} pending appointment requests.</p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)', marginTop: '6px' }}></div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Server status: Optimal (latency 24ms)</p>
              </div>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
};

export default DoctorDashboard;
