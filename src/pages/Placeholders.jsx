import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Calendar, CheckCircle2, Clock3, FileText, ShieldAlert } from 'lucide-react';
import { Button, Card, Input } from '../components/ui';
import { api } from '../services/api';

const symptomRules = [
  {
    specialty: 'Cardiologist',
    severity: 'Critical',
    keywords: ['chest', 'heart', 'palpitation', 'breath', 'faint', 'pressure'],
    recommendation: 'Possible heart-related warning signs. Seek urgent review if pain or breathlessness is severe.'
  },
  {
    specialty: 'Dermatologist',
    severity: 'Medium',
    keywords: ['skin', 'rash', 'acne', 'itch', 'allergy', 'spots'],
    recommendation: 'A dermatologist is suitable for skin irritation, rashes, allergy patches, and acne concerns.'
  },
  {
    specialty: 'Pediatrician',
    severity: 'Medium',
    keywords: ['child', 'baby', 'kid', 'infant', 'pediatric'],
    recommendation: 'A pediatrician is best for child symptoms, growth concerns, and fever in infants.'
  },
  {
    specialty: 'General Physician',
    severity: 'Low',
    keywords: ['fever', 'cold', 'flu', 'cough', 'headache', 'stomach', 'vomit', 'pain'],
    recommendation: 'A general physician can evaluate these symptoms and refer you onward if needed.'
  }
];

const preferenceKey = 'medcare_user_preferences';

const loadPreferences = (userId) => {
  try {
    const allPreferences = JSON.parse(localStorage.getItem(preferenceKey) || '{}');
    return allPreferences[userId] || { emailReminders: true, browserNotifications: true, weeklyDigest: false };
  } catch {
    return { emailReminders: true, browserNotifications: true, weeklyDigest: false };
  }
};

const savePreferences = (userId, values) => {
  const allPreferences = JSON.parse(localStorage.getItem(preferenceKey) || '{}');
  allPreferences[userId] = values;
  localStorage.setItem(preferenceKey, JSON.stringify(allPreferences));
};

const AppointmentsPage = () => {
  const user = api.auth.getCurrentUser();
  const [appointments, setAppointments] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ date: '', time: '' });
  const [statusMessage, setStatusMessage] = useState('');
  const [reportMap, setReportMap] = useState({});
  const [uploadingFor, setUploadingFor] = useState('');

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.appointments.getForUser(user.id);
      setAppointments(data);
      const reportEntries = await Promise.all(data.map(async (appointment) => [appointment.id, await api.reports.getForAppointment(appointment.id)]));
      setReportMap(Object.fromEntries(reportEntries));
    } catch (error) {
      setStatusMessage(error.message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const filteredAppointments = useMemo(() => (
    activeFilter === 'All'
      ? appointments
      : appointments.filter((appointment) => appointment.status === activeFilter)
  ), [activeFilter, appointments]);

  const summary = {
    total: appointments.length,
    upcoming: appointments.filter((appointment) => appointment.status === 'Upcoming').length,
    pending: appointments.filter((appointment) => appointment.status === 'Pending').length
  };

  const openReschedule = (appointment) => {
    setEditTarget(appointment);
    setEditForm({ date: appointment.date, time: appointment.time });
  };

  const handleReschedule = async () => {
    try {
      await api.appointments.reschedule(editTarget.id, editForm);
      setStatusMessage('Appointment rescheduled. It is back in pending review.');
      setEditTarget(null);
      loadAppointments();
    } catch (error) {
      setStatusMessage(error.message || 'Unable to reschedule this appointment.');
    }
  };

  const handleCancel = async (appointment) => {
    try {
      await api.appointments.cancel(appointment.id);
      setStatusMessage('Appointment cancelled.');
      loadAppointments();
    } catch (error) {
      setStatusMessage(error.message || 'Unable to cancel this appointment.');
    }
  };

  const handleUploadReport = async (appointment, file) => {
    if (!file) return;
    setUploadingFor(appointment.id);
    try {
      await api.reports.uploadForAppointment({
        appointmentId: appointment.id,
        patientId: appointment.patientId,
        doctorId: appointment.doctorId,
        file
      });
      setStatusMessage('Report uploaded successfully.');
      loadAppointments();
    } catch (error) {
      setStatusMessage(error.message || 'Unable to upload report.');
    } finally {
      setUploadingFor('');
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Patient</p>
          <h1>My Appointments</h1>
          <p>Track confirmed visits, pending bookings, and reschedule when plans change.</p>
        </div>
      </header>

      <div className="dashboard-grid dashboard-grid-4">
        <Card className="stat-card"><div className="stat-icon"><Calendar size={22} /></div><p>Total</p><h3>{summary.total}</h3></Card>
        <Card className="stat-card"><div className="stat-icon"><CheckCircle2 size={22} /></div><p>Upcoming</p><h3>{summary.upcoming}</h3></Card>
        <Card className="stat-card"><div className="stat-icon"><Clock3 size={22} /></div><p>Pending</p><h3>{summary.pending}</h3></Card>
        <Card className="stat-card"><div className="stat-icon"><Bell size={22} /></div><p>Notifications</p><h3>{Math.max(summary.upcoming, summary.pending)}</h3></Card>
      </div>

      <div className="filter-row">
        {['All', 'Upcoming', 'Pending', 'Completed', 'Cancelled'].map((filter) => (
          <button
            key={filter}
            className={`btn ${activeFilter === filter ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveFilter(filter)}
          >
            {filter}
          </button>
        ))}
      </div>

      {statusMessage && <p className={statusMessage.includes('Unable') ? 'form-error' : 'form-notice'}>{statusMessage}</p>}

      {loading ? (
        <Card>Loading appointments...</Card>
      ) : filteredAppointments.length ? (
        <div className="page-stack">
          {filteredAppointments.map((appointment) => (
            <Card key={appointment.id} className="appointment-card">
              <div style={{ width: '100%' }}>
                <div className="appointment-card">
                  <div>
                    <h3>{appointment.doctorName}</h3>
                    <p>{appointment.type}</p>
                    <small>{appointment.date} at {appointment.time}</small>
                  </div>
                  <div className="appointment-meta">
                    <span className="status-pill">{appointment.status}</span>
                    <span className="status-pill" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                      {appointment.severity}
                    </span>
                    {['Upcoming', 'Pending'].includes(appointment.status) && (
                      <>
                        <Button variant="ghost" onClick={() => openReschedule(appointment)}>Reschedule</Button>
                        <Button variant="ghost" onClick={() => handleCancel(appointment)} style={{ color: 'var(--danger)' }}>Cancel</Button>
                      </>
                    )}
                  </div>
                </div>

                <div className="settings-grid" style={{ marginTop: '1rem' }}>
                  <Card style={{ padding: '1rem' }}>
                    <h4 style={{ marginBottom: '0.75rem' }}>Doctor Note</h4>
                    <p style={{ color: 'var(--text-secondary)' }}>
                      {appointment.notes || 'No doctor note has been added yet.'}
                    </p>
                  </Card>
                  <Card style={{ padding: '1rem' }}>
                    <h4 style={{ marginBottom: '0.75rem' }}>Reports & Prescriptions</h4>
                    <div className="page-stack">
                      {(reportMap[appointment.id] || []).length ? reportMap[appointment.id].map((report) => (
                        <a key={report.id} href={report.url} target="_blank" rel="noreferrer" className="btn btn-ghost" style={{ justifyContent: 'flex-start' }}>
                          {report.name}
                        </a>
                      )) : <p style={{ color: 'var(--text-secondary)' }}>No files uploaded yet.</p>}
                      <label className="btn btn-primary" style={{ width: 'fit-content' }}>
                        {uploadingFor === appointment.id ? 'Uploading...' : 'Upload Report'}
                        <input
                          type="file"
                          hidden
                          onChange={(event) => handleUploadReport(appointment, event.target.files?.[0])}
                        />
                      </label>
                    </div>
                  </Card>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>No appointments match this filter yet.</Card>
      )}

      {editTarget && (
        <div className="dialog-overlay">
          <Card className="dialog-card">
            <div className="section-heading">
              <div>
                <h2>Reschedule Appointment</h2>
                <p>{editTarget.doctorName}</p>
              </div>
            </div>
            <div className="page-stack">
              <Input label="New Date" type="date" value={editForm.date} onChange={(event) => setEditForm({ ...editForm, date: event.target.value })} />
              <Input label="New Time" type="time" value={editForm.time} onChange={(event) => setEditForm({ ...editForm, time: event.target.value })} />
            </div>
            <div className="settings-actions" style={{ marginTop: '1rem' }}>
              <Button variant="ghost" onClick={() => setEditTarget(null)}>Close</Button>
              <Button onClick={handleReschedule}>Save</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

const PatientsPage = () => {
  const user = api.auth.getCurrentUser();
  const [appointments, setAppointments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    api.appointments.getForDoctor(user.id)
      .then(setAppointments)
      .catch((error) => setStatusMessage(error.message || 'Unable to load patients.'));
  }, [user.id]);

  const patients = useMemo(() => {
    const byPatient = new Map();
    appointments.forEach((appointment) => {
      const existing = byPatient.get(appointment.patientId) || {
        id: appointment.patientId,
        name: appointment.patientName,
        visits: 0,
        latestDate: appointment.date,
        pending: 0,
        critical: false
      };
      existing.visits += 1;
      existing.latestDate = appointment.date > existing.latestDate ? appointment.date : existing.latestDate;
      existing.pending += appointment.status === 'Pending' ? 1 : 0;
      existing.critical = existing.critical || appointment.severity === 'Critical';
      byPatient.set(appointment.patientId, existing);
    });

    return [...byPatient.values()].filter((patient) =>
      patient.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [appointments, search]);

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Doctor</p>
          <h1>My Patients</h1>
          <p>Review your patient roster, pending requests, and critical cases.</p>
        </div>
      </header>

      <div style={{ maxWidth: '380px' }}>
        <Input label="Search patient" placeholder="Type patient name..." value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>

      {statusMessage && <p className="form-error">{statusMessage}</p>}

      <div className="grid grid-cols-2 gap-6">
        {patients.length ? patients.map((patient) => (
          <Card key={patient.id} className="patient-card">
            <div>
              <h3>{patient.name}</h3>
              <p>{patient.visits} visits</p>
              <small>Last appointment: {patient.latestDate}</small>
            </div>
            <div className="patient-tags">
              {patient.pending > 0 && <span className="status-pill">{patient.pending} pending</span>}
              {patient.critical && (
                <span className="status-pill" style={{ background: 'rgba(239, 68, 68, 0.16)', color: 'var(--danger)' }}>
                  Critical
                </span>
              )}
            </div>
          </Card>
        )) : (
          <Card>No patients found for this search.</Card>
        )}
      </div>
    </div>
  );
};

const SettingsPage = () => {
  const user = api.auth.getCurrentUser();
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', avatarUrl: '' });
  const [preferences, setPreferences] = useState(loadPreferences(user.id));
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.auth.getCurrentProfile().then((data) => {
      if (!data) return;
      setProfile({
        name: data.name || '',
        email: data.email || '',
        phone: data.phone || '',
        avatarUrl: data.avatarUrl || ''
      });
    }).catch((error) => setStatus(error.message || 'Unable to load settings.'));
  }, []);

  const saveSettings = async () => {
    setStatus('');
    try {
      await api.auth.updateProfile(profile);
      savePreferences(user.id, preferences);
      setStatus('Settings saved successfully.');
    } catch (error) {
      setStatus(error.message || 'Unable to save settings.');
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Account</p>
          <h1>Settings</h1>
          <p>Update profile details, reminders, and notification preferences.</p>
        </div>
      </header>

      <div className="settings-grid">
        <Card>
          <div className="section-heading">
            <div>
              <h2>Profile</h2>
              <p>Your basic account information.</p>
            </div>
          </div>
          <div className="page-stack">
            <Input label="Full Name" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
            <Input label="Email" value={profile.email} disabled />
            <Input label="Phone" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} />
            <Input label="Avatar URL" value={profile.avatarUrl} onChange={(event) => setProfile({ ...profile, avatarUrl: event.target.value })} />
          </div>
        </Card>

        <Card>
          <div className="section-heading">
            <div>
              <h2>Preferences</h2>
              <p>Choose how MedCare reminds and updates you.</p>
            </div>
          </div>
          <div className="toggle-list">
            {[
              ['emailReminders', 'Email reminders'],
              ['browserNotifications', 'Browser notifications'],
              ['weeklyDigest', 'Weekly health digest']
            ].map(([key, label]) => (
              <label key={key} className="toggle-row">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={preferences[key]}
                  onChange={(event) => setPreferences({ ...preferences, [key]: event.target.checked })}
                />
              </label>
            ))}
          </div>
        </Card>
      </div>

      <div className="settings-actions">
        {status && <p className={status.includes('successfully') ? 'form-notice' : 'form-error'}>{status}</p>}
        <Button onClick={saveSettings}>Save Settings</Button>
      </div>
    </div>
  );
};

const AssistantPage = () => {
  const user = api.auth.getCurrentUser();
  const [doctors, setDoctors] = useState([]);
  const [symptoms, setSymptoms] = useState('');
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    api.doctors.getAll()
      .then(setDoctors)
      .catch((error) => setStatusMessage(error.message || 'Unable to load doctors for assistant.'));
  }, []);

  const analyzeSymptoms = async () => {
    const lower = symptoms.toLowerCase();
    const match = symptomRules.find((rule) => rule.keywords.some((keyword) => lower.includes(keyword))) || symptomRules[3];
    const doctor = doctors.find((item) => item.specialty === match.specialty) || doctors[0];

    const nextResult = {
      specialty: match.specialty,
      severity: match.severity,
      recommendation: match.recommendation,
      doctorName: doctor?.name || 'Suggested doctor',
      availability: doctor?.availability?.join(', ') || 'No slot available yet'
    };

    setResult(nextResult);
    setSaving(true);
    setStatusMessage('');
    try {
      await api.symptoms.submitReport({
        patientId: user.id,
        symptoms,
        suggestedSpecialty: nextResult.specialty,
        severity: nextResult.severity,
        recommendation: nextResult.recommendation
      });
      setStatusMessage('Symptom report saved for follow-up.');
    } catch (error) {
      setStatusMessage(error.message || 'Unable to save symptom report.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Assistant</p>
          <h1>AI Health Assistant</h1>
          <p>Describe symptoms and get a specialty recommendation with likely doctor availability.</p>
        </div>
      </header>

      <div className="settings-grid">
        <Card>
          <div className="section-heading">
            <div>
              <h2>Symptom intake</h2>
              <p>Write what you are feeling in plain language.</p>
            </div>
          </div>
          <div className="page-stack">
            <textarea
              className="input-field"
              rows="8"
              placeholder="Example: chest pain, shortness of breath, and pressure while walking"
              value={symptoms}
              onChange={(event) => setSymptoms(event.target.value)}
            />
            <Button onClick={analyzeSymptoms} disabled={!symptoms.trim()}>
              Analyze Symptoms
            </Button>
          </div>
        </Card>

        <Card>
          <div className="section-heading">
            <div>
              <h2>Recommendation</h2>
              <p>Best current suggestion from your symptom description.</p>
            </div>
          </div>
          {result ? (
            <div className="page-stack">
              <div className="assistant-result">
                <ShieldAlert size={18} />
                <strong>{result.severity} priority</strong>
              </div>
              <p><strong>Specialty:</strong> {result.specialty}</p>
              <p><strong>Recommended doctor:</strong> {result.doctorName}</p>
              <p><strong>Likely availability:</strong> {result.availability}</p>
              <p><strong>Advice:</strong> {result.recommendation}</p>
              <small style={{ color: 'var(--text-secondary)' }}>
                {saving ? 'Saving symptom report...' : statusMessage || 'Ready to save your next report.'}
              </small>
            </div>
          ) : (
            <div className="empty-state">
              <FileText size={42} />
              <p>{statusMessage || 'No recommendation yet. Submit symptoms to generate one.'}</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export { AppointmentsPage, PatientsPage, SettingsPage, AssistantPage };
