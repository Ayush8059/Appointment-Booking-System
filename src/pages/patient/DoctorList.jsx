import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, X } from 'lucide-react';
import { Card, Button, Input } from '../../components/ui';
import { api } from '../../services/api';

const DoctorList = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const specialtyFromQuery = searchParams.get('specialty') || 'All';
  const doctorIdFromQuery = searchParams.get('doctorId') || '';
  const symptomsFromQuery = searchParams.get('symptoms') || '';
  const severityFromQuery = searchParams.get('severity') || '';
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState(specialtyFromQuery);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookingSlot, setBookingSlot] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingSymptoms, setBookingSymptoms] = useState('');
  const [bookingSeverity, setBookingSeverity] = useState(severityFromQuery || 'Low');
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    api.doctors.getAll()
      .then((fetchedDoctors) => {
        setDoctors(fetchedDoctors);
        const recommendedDoctor = doctorIdFromQuery
          ? fetchedDoctors.find((doctor) => doctor.id === doctorIdFromQuery)
          : null;

        if (recommendedDoctor) {
          setSelectedDoctor(recommendedDoctor);
          setBookingDate(today);
          setBookingSlot(recommendedDoctor.availableSlots?.[0] || '');
          setBookingSymptoms(symptomsFromQuery);
          setBookingSeverity(severityFromQuery || 'Low');
          setStatusMessage(`Recommended doctor loaded: ${recommendedDoctor.name}. Review details and confirm your booking.`);
        }
      })
      .catch((error) => setStatusMessage(error.message || 'Unable to load doctors.'));
  }, [doctorIdFromQuery, severityFromQuery, symptomsFromQuery, today]);

  const filteredDoctors = useMemo(() => {
    let result = doctors;
    if (searchTerm) {
      result = result.filter((doctor) =>
        doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doctor.specialty.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (selectedSpecialty !== 'All') {
      result = result.filter((doctor) => doctor.specialty === selectedSpecialty);
    }
    return result;
  }, [searchTerm, selectedSpecialty, doctors]);

  const specialties = ['All', ...new Set(doctors.map((doctor) => doctor.specialty))];

  const openDoctor = (doctor) => {
    setSelectedDoctor(doctor);
    setBookingSlot(doctor.availableSlots?.[0] || '');
    setBookingDate(today);
    setBookingSymptoms('');
    setBookingSeverity('Low');
    setBookingSuccess(false);
    setStatusMessage('');
  };

  const handleBook = async () => {
    if (!selectedDoctor || !bookingSlot || !bookingDate) return;

    try {
      const user = api.auth.getCurrentUser();
      await api.appointments.book({
        doctorId: selectedDoctor.id,
        patientId: user.id,
        date: bookingDate,
        time: bookingSlot,
        type: 'Consultation',
        symptoms: bookingSymptoms,
        severity: bookingSeverity
      });
      setBookingSuccess(true);
      setStatusMessage('Appointment submitted successfully. It will appear in your bookings.');
      setTimeout(() => {
        setSelectedDoctor(null);
        setBookingSuccess(false);
      }, 1800);
    } catch (error) {
      setStatusMessage(error.message || 'Unable to book appointment.');
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Patient</p>
          <h1>Find a Doctor</h1>
          <p>Book a specialist with a real appointment date, symptoms, and priority level.</p>
        </div>
      </header>

      {statusMessage && <p className={statusMessage.includes('Unable') ? 'form-error' : 'form-notice'}>{statusMessage}</p>}

      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '300px' }}>
          <Input
            placeholder="Search by name or specialty..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
        <div className="filter-row">
          {specialties.map((specialty) => (
            <button
              key={specialty}
              onClick={() => setSelectedSpecialty(specialty)}
              className={`btn ${selectedSpecialty === specialty ? 'btn-primary' : 'btn-ghost'}`}
            >
              {specialty}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {filteredDoctors.length ? filteredDoctors.map((doctor) => (
          <Card key={doctor.id} className="patient-card">
            <div style={{ display: 'flex', gap: '1rem' }}>
              <img
                src={doctor.image}
                alt={doctor.name}
                style={{ width: '96px', height: '96px', borderRadius: 'var(--radius-md)', objectFit: 'cover' }}
              />
              <div>
                <h3>{doctor.name}</h3>
                <p>{doctor.specialty}</p>
                <small>{doctor.experience} experience</small>
                <p style={{ marginTop: '0.35rem', color: 'var(--text-secondary)' }}>Consultation fee: Rs. {doctor.fee}</p>
                <p style={{ color: 'var(--text-secondary)' }}>Days: {doctor.availableDays.join(', ') || 'Not shared yet'}</p>
                {doctor.breakLabel && <p style={{ color: 'var(--warning)' }}>Break: {doctor.breakLabel}</p>}
                <p style={{ marginTop: '0.6rem', color: 'var(--text-secondary)' }}>{doctor.about}</p>
              </div>
            </div>
            <div className="patient-tags">
              <Button onClick={() => openDoctor(doctor)}>Book Appointment</Button>
            </div>
          </Card>
        )) : doctors.length ? (
          <Card>No doctors match this search yet. Try another specialty or open the assistant for guidance.</Card>
        ) : null}
      </div>

      {selectedDoctor && (
        <div className="dialog-overlay">
          <Card className="dialog-card booking-dialog-card">
            <button className="dialog-close" onClick={() => setSelectedDoctor(null)} aria-label="Close booking">
              <X size={22} />
            </button>

            {bookingSuccess ? (
              <div className="empty-state">
                <Calendar size={40} />
                <p>Booking request sent to {selectedDoctor.name}.</p>
              </div>
            ) : (
              <>
                <div className="section-heading">
                  <div>
                    <h2>Book Appointment</h2>
                    <p>{selectedDoctor.name} - {selectedDoctor.specialty}</p>
                  </div>
                </div>

                <div className="page-stack booking-form-stack">
                  <div className="input-group">
                    <label>Appointment Date</label>
                    <input
                      className="input-field booking-date-input"
                      type="date"
                      min={today}
                      value={bookingDate}
                      onChange={(event) => setBookingDate(event.target.value)}
                    />
                    <small className="helper-copy">Choose any upcoming date.</small>
                  </div>
                  <div className="input-group">
                    <label>Available Time Slot</label>
                    <div className="filter-row booking-slot-row">
                      {selectedDoctor.availableSlots.length ? selectedDoctor.availableSlots.map((slot, index) => (
                        <button
                          key={slot}
                          onClick={() => setBookingSlot(slot)}
                          className={`btn ${bookingSlot === slot ? 'btn-primary' : 'btn-ghost'}`}
                          type="button"
                        >
                          {selectedDoctor.availability[index] || slot}
                        </button>
                      )) : <span style={{ color: 'var(--text-secondary)' }}>No time slots configured yet.</span>}
                    </div>
                    {selectedDoctor.breakLabel && <small style={{ color: 'var(--warning)' }}>Doctor break time: {selectedDoctor.breakLabel}</small>}
                  </div>
                  <div className="input-group">
                    <label>Severity</label>
                    <select className="input-field" value={bookingSeverity} onChange={(event) => setBookingSeverity(event.target.value)}>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label>Symptoms or reason</label>
                    <textarea
                      className="input-field booking-textarea"
                      rows="5"
                      value={bookingSymptoms}
                      onChange={(event) => setBookingSymptoms(event.target.value)}
                      placeholder="Describe symptoms or visit reason"
                    />
                  </div>
                  <Button onClick={handleBook} disabled={!bookingDate || !bookingSlot} style={{ width: '100%' }}>Confirm Booking</Button>
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {!doctors.length && (
        <Card>
          <div className="page-stack" style={{ gap: '0.85rem' }}>
            <h3 style={{ fontSize: '1.1rem' }}>Doctors are not available to book yet</h3>
            <p style={{ color: 'var(--text-secondary)' }}>
              We could not find any active doctor schedules right now. You can still use the assistant for symptom
              guidance, or contact support so the team can activate doctor availability.
            </p>
            <div className="filter-row">
              <Button onClick={() => navigate('/patient/assistant')}>Open Assistant</Button>
              <Button variant="ghost" onClick={() => navigate('/contact')}>Contact Support</Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default DoctorList;
