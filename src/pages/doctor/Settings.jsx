import React, { useEffect, useState } from 'react';
import { Button, Card, Input } from '../../components/ui';
import { api } from '../../services/api';

const defaultDoctorSettings = {
  specialty: '',
  experienceYears: '',
  consultationFee: '',
  about: '',
  availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  availableSlots: ['09:00', '10:00', '11:00'],
  breakStart: '',
  breakEnd: '',
  isAcceptingPatients: true
};

const defaultSlotDraft = {
  hour: '09',
  minute: '00',
  meridiem: 'AM'
};

const weekdayOptions = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const minuteOptions = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'));

const formatTimeLabel = (value) => {
  if (!value) return '';
  const [hourText = '00', minuteText = '00'] = value.split(':');
  const hour = Number(hourText);
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${String(displayHour).padStart(2, '0')}:${minuteText} ${period}`;
};

const to24HourTime = ({ hour, minute, meridiem }) => {
  const numericHour = Number(hour);
  if (!numericHour || !minute || !meridiem) return '';

  let convertedHour = numericHour % 12;
  if (meridiem === 'PM') convertedHour += 12;
  return `${String(convertedHour).padStart(2, '0')}:${minute}`;
};

const toTimeDraft = (value) => {
  if (!value) return defaultSlotDraft;
  const [hourText = '09', minuteText = '00'] = value.split(':');
  const hour = Number(hourText);
  const meridiem = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return {
    hour: String(displayHour).padStart(2, '0'),
    minute: minuteText,
    meridiem
  };
};

const DoctorSettings = () => {
  const [form, setForm] = useState(defaultDoctorSettings);
  const [status, setStatus] = useState('');
  const [slotDraft, setSlotDraft] = useState(defaultSlotDraft);
  const [breakStartDraft, setBreakStartDraft] = useState(defaultSlotDraft);
  const [breakEndDraft, setBreakEndDraft] = useState({ hour: '01', minute: '00', meridiem: 'PM' });

  useEffect(() => {
    api.doctors.getMine()
      .then((data) => {
        if (!data) return;

        setForm({
          specialty: data.specialty || '',
          experienceYears: data.experience_years ? String(data.experience_years) : '',
          consultationFee: data.consultation_fee ? String(data.consultation_fee) : '',
          about: data.about || '',
          availableDays: data.available_days?.length ? data.available_days : defaultDoctorSettings.availableDays,
          availableSlots: data.available_slots?.length ? data.available_slots : defaultDoctorSettings.availableSlots,
          breakStart: data.break_start || '',
          breakEnd: data.break_end || '',
          isAcceptingPatients: data.is_accepting_patients ?? true
        });

        setSlotDraft(data.available_slots?.[0] ? toTimeDraft(data.available_slots[0]) : defaultSlotDraft);
        setBreakStartDraft(data.break_start ? toTimeDraft(data.break_start) : defaultSlotDraft);
        setBreakEndDraft(data.break_end ? toTimeDraft(data.break_end) : { hour: '01', minute: '00', meridiem: 'PM' });
      })
      .catch((error) => setStatus(error.message || 'Unable to load doctor settings.'));
  }, []);

  const toggleDay = (day) => {
    setForm((current) => ({
      ...current,
      availableDays: current.availableDays.includes(day)
        ? current.availableDays.filter((item) => item !== day)
        : [...current.availableDays, day]
    }));
  };

  const addSlot = () => {
    const nextSlot = to24HourTime(slotDraft);
    if (!nextSlot) return;

    setForm((current) => {
      if (current.availableSlots.includes(nextSlot)) return current;
      const availableSlots = [...current.availableSlots, nextSlot].sort();
      return { ...current, availableSlots };
    });
  };

  const removeSlot = (slot) => {
    setForm((current) => ({
      ...current,
      availableSlots: current.availableSlots.filter((item) => item !== slot)
    }));
  };

  const applyBreakWindow = () => {
    setForm((current) => ({
      ...current,
      breakStart: to24HourTime(breakStartDraft),
      breakEnd: to24HourTime(breakEndDraft)
    }));
  };

  const clearBreakWindow = () => {
    setForm((current) => ({
      ...current,
      breakStart: '',
      breakEnd: ''
    }));
  };

  const save = async () => {
    setStatus('');
    try {
      await api.doctors.saveMine(form);
      setStatus('Doctor schedule saved successfully.');
    } catch (error) {
      setStatus(error.message || 'Unable to save doctor settings.');
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Doctor</p>
          <h1>Schedule Settings</h1>
          <p>Edit your specialty, fee, working days, available consultation slots, and visible break time.</p>
        </div>
      </header>

      <div className="settings-grid">
        <Card>
          <div className="page-stack">
            <Input label="Specialty" value={form.specialty} onChange={(event) => setForm({ ...form, specialty: event.target.value })} />
            <Input
              label="Experience Years"
              type="number"
              min="0"
              placeholder="Enter years of experience"
              value={form.experienceYears}
              onChange={(event) => setForm({ ...form, experienceYears: event.target.value })}
            />
            <Input
              label="Consultation Fee"
              type="number"
              min="0"
              step="1"
              placeholder="Enter consultation fee"
              value={form.consultationFee}
              onChange={(event) => setForm({ ...form, consultationFee: event.target.value })}
            />
            <div className="input-group">
              <label>About</label>
              <textarea className="input-field" rows="5" value={form.about} onChange={(event) => setForm({ ...form, about: event.target.value })} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="page-stack">
            <div className="input-group">
              <label>Available Days</label>
              <div className="filter-row">
                {weekdayOptions.map((day) => (
                  <button
                    key={day}
                    type="button"
                    className={`btn ${form.availableDays.includes(day) ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => toggleDay(day)}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group">
              <label>Available Time Slots</label>
              <div className="time-builder-row">
                <select className="input-field" value={slotDraft.hour} onChange={(event) => setSlotDraft({ ...slotDraft, hour: event.target.value })}>
                  {Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')).map((hour) => (
                    <option key={hour} value={hour}>{hour}</option>
                  ))}
                </select>
                <select className="input-field" value={slotDraft.minute} onChange={(event) => setSlotDraft({ ...slotDraft, minute: event.target.value })}>
                  {minuteOptions.map((minute) => (
                    <option key={minute} value={minute}>{minute}</option>
                  ))}
                </select>
                <select className="input-field" value={slotDraft.meridiem} onChange={(event) => setSlotDraft({ ...slotDraft, meridiem: event.target.value })}>
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
                <Button type="button" onClick={addSlot}>Add Slot</Button>
              </div>
              <div className="time-chip-list">
                {form.availableSlots.length ? form.availableSlots.map((slot) => (
                  <button key={slot} type="button" className="time-chip" onClick={() => removeSlot(slot)}>
                    {formatTimeLabel(slot)} <span>Remove</span>
                  </button>
                )) : <p className="helper-copy">No time slots added yet.</p>}
              </div>
            </div>

            <div className="input-group">
              <label>Break Time Visible To Patients</label>
              <div className="time-builder-stack">
                <div className="time-builder-row">
                  <span className="time-builder-label">Start</span>
                  <select className="input-field" value={breakStartDraft.hour} onChange={(event) => setBreakStartDraft({ ...breakStartDraft, hour: event.target.value })}>
                    {Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')).map((hour) => (
                      <option key={hour} value={hour}>{hour}</option>
                    ))}
                  </select>
                  <select className="input-field" value={breakStartDraft.minute} onChange={(event) => setBreakStartDraft({ ...breakStartDraft, minute: event.target.value })}>
                    {minuteOptions.map((minute) => (
                      <option key={minute} value={minute}>{minute}</option>
                    ))}
                  </select>
                  <select className="input-field" value={breakStartDraft.meridiem} onChange={(event) => setBreakStartDraft({ ...breakStartDraft, meridiem: event.target.value })}>
                    <option value="AM">AM</option>
                    <option value="PM">PM</option>
                  </select>
                </div>
                <div className="time-builder-row">
                  <span className="time-builder-label">End</span>
                  <select className="input-field" value={breakEndDraft.hour} onChange={(event) => setBreakEndDraft({ ...breakEndDraft, hour: event.target.value })}>
                    {Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')).map((hour) => (
                      <option key={hour} value={hour}>{hour}</option>
                    ))}
                  </select>
                  <select className="input-field" value={breakEndDraft.minute} onChange={(event) => setBreakEndDraft({ ...breakEndDraft, minute: event.target.value })}>
                    {minuteOptions.map((minute) => (
                      <option key={minute} value={minute}>{minute}</option>
                    ))}
                  </select>
                  <select className="input-field" value={breakEndDraft.meridiem} onChange={(event) => setBreakEndDraft({ ...breakEndDraft, meridiem: event.target.value })}>
                    <option value="AM">AM</option>
                    <option value="PM">PM</option>
                  </select>
                </div>
                <div className="filter-row">
                  <Button type="button" onClick={applyBreakWindow}>Save Break Time</Button>
                  <Button type="button" variant="ghost" onClick={clearBreakWindow}>Clear Break</Button>
                </div>
                <p className="helper-copy">
                  {form.breakStart && form.breakEnd
                    ? `Patients will see your break as ${formatTimeLabel(form.breakStart)} - ${formatTimeLabel(form.breakEnd)}.`
                    : 'No break time is visible right now.'}
                </p>
              </div>
            </div>

            <label className="toggle-row">
              <span>Accepting new patients</span>
              <input
                type="checkbox"
                checked={form.isAcceptingPatients}
                onChange={(event) => setForm({ ...form, isAcceptingPatients: event.target.checked })}
              />
            </label>
          </div>
        </Card>
      </div>

      <div className="settings-actions">
        {status && <p className={status.includes('successfully') ? 'form-notice' : 'form-error'}>{status}</p>}
        <Button onClick={save}>Save Doctor Settings</Button>
      </div>
    </div>
  );
};

export default DoctorSettings;
