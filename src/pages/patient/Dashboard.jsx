import React, { useEffect, useState } from 'react';
import { Card, Button } from '../../components/ui';
import { api } from '../../services/api';
import { Calendar, Clock, User, ChevronRight, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';

const PatientDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const user = api.auth.getCurrentUser();

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const data = await api.appointments.getForUser(user.id);
        setAppointments(data);
      } catch (err) {
        setStatusMessage(err.message || 'Unable to load patient dashboard.');
      } finally {
        setLoading(false);
      }
    };
    fetchAppointments();
  }, [user.id]);

  const upcoming = appointments.filter(a => a.status === 'Upcoming');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <header>
        <h1 style={{ fontSize: '1.875rem', marginBottom: '0.5rem' }}>Welcome back, {user.name.split(' ')[0]}!</h1>
        <p style={{ color: 'var(--text-secondary)' }}>You have {upcoming.length} upcoming appointments this week.</p>
      </header>

      {statusMessage && <p className="form-error">{statusMessage}</p>}

      <div className="grid grid-cols-3 gap-6">
        <Card style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)', color: 'white', border: 'none' }}>
          <div style={{ background: 'rgba(255,255,255,0.2)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <Calendar size={32} />
          </div>
          <div>
            <p style={{ fontSize: '0.875rem', opacity: 0.9 }}>Total Bookings</p>
            <h3 style={{ fontSize: '1.5rem' }}>{appointments.length}</h3>
          </div>
        </Card>

        <Card style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ background: 'var(--accent-soft)', padding: '1rem', borderRadius: 'var(--radius-md)', color: 'var(--accent-primary)' }}>
            <Activity size={32} />
          </div>
          <div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Upcoming</p>
            <h3 style={{ fontSize: '1.5rem' }}>{upcoming.length}</h3>
          </div>
        </Card>

        <Card style={{ padding: 0, overflow: 'hidden', border: 'none' }}>
          <Link to="/patient/doctors" style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}>
            <div style={{ padding: '1.5rem', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', backgroundColor: 'var(--bg-tertiary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600 }}>Book New Appointment</span>
                <ChevronRight size={20} />
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Find the best specialists near you</p>
            </div>
          </Link>
        </Card>
      </div>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.25rem' }}>Upcoming Appointments</h2>
          <Link to="/patient/appointments" style={{ fontSize: '0.875rem', color: 'var(--accent-primary)', fontWeight: 600, textDecoration: 'none' }}>View All</Link>
        </div>

        {loading ? (
          <p>Loading your appointments...</p>
        ) : upcoming.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {upcoming.map((apt) => (
              <Card key={apt.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <User size={24} color="var(--accent-primary)" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1rem' }}>{apt.doctorName}</h4>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{apt.type}</p>
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '2rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                    <Calendar size={16} />
                    <span>{apt.date}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                    <Clock size={16} />
                    <span>{apt.time}</span>
                  </div>
                </div>

                <div style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 600 }}>
                  Confirmed
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card style={{ textAlign: 'center', padding: '3rem' }}>
            <Calendar size={48} style={{ color: 'var(--text-tertiary)', marginBottom: '1rem' }} />
            <p style={{ color: 'var(--text-secondary)' }}>No upcoming appointments found.</p>
            <Link to="/patient/doctors" style={{ textDecoration: 'none' }}>
              <Button style={{ marginTop: '1rem' }}>Book Now</Button>
            </Link>
          </Card>
        )}
      </section>
    </div>
  );
};

export default PatientDashboard;
