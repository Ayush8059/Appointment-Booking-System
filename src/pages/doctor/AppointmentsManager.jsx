import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Check, Clock, FileText, User, X } from 'lucide-react';
import { Button, Card, Input } from '../../components/ui';
import { api } from '../../services/api';

const AppointmentsManager = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [statusMessage, setStatusMessage] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [reportMap, setReportMap] = useState({});
  const user = api.auth.getCurrentUser();

  const fetchAppointments = useCallback(async () => {
    try {
      const data = await api.appointments.getForDoctor(user.id);
      setAppointments(data);
      setNoteDrafts(Object.fromEntries(data.map((appointment) => [appointment.id, appointment.notes || ''])));
      const reportEntries = await Promise.all(data.map(async (appointment) => [appointment.id, await api.reports.getForAppointment(appointment.id)]));
      setReportMap(Object.fromEntries(reportEntries));
    } catch (err) {
      setStatusMessage(err.message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const filteredAppointments = useMemo(() => (
    filter === 'All' ? appointments : appointments.filter((appointment) => appointment.status === filter)
  ), [appointments, filter]);

  const handleStatusUpdate = async (id, status) => {
    try {
      await api.appointments.updateStatus(id, status);
      setStatusMessage(`Appointment marked as ${status}.`);
      fetchAppointments();
    } catch (error) {
      setStatusMessage(error.message || 'Unable to update appointment status.');
    }
  };

  const handleSaveNote = async (id) => {
    try {
      await api.appointments.updateNotes(id, noteDrafts[id] || '');
      setStatusMessage('Doctor note saved.');
      fetchAppointments();
    } catch (error) {
      setStatusMessage(error.message || 'Unable to save doctor note.');
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Doctor</p>
          <h1>Appointment Requests</h1>
          <p>Review bookings, approve or reject visits, and keep notes on each patient case.</p>
        </div>
      </header>

      <div className="filter-row">
        {['All', 'Pending', 'Upcoming', 'Completed', 'Cancelled'].map((item) => (
          <button key={item} className={`btn ${filter === item ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilter(item)}>
            {item}
          </button>
        ))}
      </div>

      {statusMessage && <p className={statusMessage.includes('Unable') ? 'form-error' : 'form-notice'}>{statusMessage}</p>}

      {loading ? (
        <Card>Loading appointments...</Card>
      ) : (
        <div className="page-stack">
          {filteredAppointments.map((appointment) => (
            <Card key={appointment.id}>
              <div className="appointment-card">
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                    <User size={24} />
                  </div>
                  <div>
                    <h3>{appointment.patientName}</h3>
                    <p>{appointment.type}</p>
                    <small>{appointment.date} at {appointment.time}</small>
                  </div>
                </div>

                <div className="appointment-meta">
                  <span className="status-pill">{appointment.status}</span>
                  <span className="status-pill" style={{ background: 'var(--bg-tertiary)', color: appointment.severity === 'Critical' ? 'var(--danger)' : 'var(--text-primary)' }}>
                    {appointment.severity}
                  </span>
                </div>
              </div>

              <div className="settings-grid" style={{ marginTop: '1rem' }}>
                <Card style={{ padding: '1rem' }}>
                  <div className="page-stack">
                    <p><strong>Symptoms:</strong> {appointment.symptoms || 'No symptoms provided.'}</p>
                    <div className="filter-row">
                      {appointment.status !== 'Upcoming' && <Button onClick={() => handleStatusUpdate(appointment.id, 'Upcoming')}><Check size={16} /> Accept</Button>}
                      {appointment.status !== 'Cancelled' && <Button variant="ghost" style={{ color: 'var(--danger)' }} onClick={() => handleStatusUpdate(appointment.id, 'Cancelled')}><X size={16} /> Reject</Button>}
                      {appointment.status !== 'Completed' && <Button variant="ghost" onClick={() => handleStatusUpdate(appointment.id, 'Completed')}><Calendar size={16} /> Complete</Button>}
                    </div>
                  </div>
                </Card>

                <Card style={{ padding: '1rem' }}>
                  <div className="input-group">
                    <label>Doctor Note</label>
                    <textarea
                      className="input-field"
                      rows="5"
                      value={noteDrafts[appointment.id] || ''}
                      onChange={(event) => setNoteDrafts((current) => ({ ...current, [appointment.id]: event.target.value }))}
                      placeholder="Add diagnosis note, follow-up plan, or observation"
                    />
                  </div>
                  <div className="settings-actions" style={{ marginTop: '1rem' }}>
                    <small style={{ color: 'var(--text-secondary)' }}>{appointment.notes ? 'Saved note exists' : 'No note saved yet'}</small>
                    <Button onClick={() => handleSaveNote(appointment.id)}><FileText size={16} /> Save Note</Button>
                  </div>
                  <div className="page-stack" style={{ marginTop: '1rem' }}>
                    <strong>Attached Reports</strong>
                    {(reportMap[appointment.id] || []).length ? reportMap[appointment.id].map((report) => (
                      <a key={report.id} href={report.url} target="_blank" rel="noreferrer" className="btn btn-ghost" style={{ justifyContent: 'flex-start' }}>
                        {report.name}
                      </a>
                    )) : <small style={{ color: 'var(--text-secondary)' }}>No report files uploaded yet.</small>}
                  </div>
                </Card>
              </div>
            </Card>
          ))}

          {!filteredAppointments.length && (
            <Card>No appointments found for this filter.</Card>
          )}
        </div>
      )}
    </div>
  );
};

export default AppointmentsManager;
