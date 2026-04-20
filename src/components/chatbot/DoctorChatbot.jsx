import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, RefreshCcw, Send, TrendingUp, Users, X } from 'lucide-react';
import { Button, Card } from '../ui';
import { api } from '../../services/api';

const quickPrompts = [
  'How many pending appointments do I have?',
  'Which patients are critical?',
  'Show today schedule',
  'Refresh appointments'
];

const formatPatientList = (appointments) => {
  if (!appointments.length) return 'No patients found for this view.';
  return appointments
    .map((appointment) => `${appointment.patientName} at ${appointment.time} (${appointment.severity}, ${appointment.status})`)
    .join('; ');
};

const DoctorChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: "Hello Doctor. Ask me about today's patients, pending appointments, or critical cases.", sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const user = api.auth.getCurrentUser();
  const navigate = useNavigate();

  const loadAppointments = useCallback(async () => {
    try {
      const data = await api.appointments.getForDoctor(user.id);
      setAppointments(data);
      setStatusMessage('');
      return data;
    } catch (error) {
      const message = error.message || 'Unable to load doctor appointments.';
      setStatusMessage(message);
      return [];
    }
  }, [user.id]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const appointmentSummary = useMemo(() => {
    const pending = appointments.filter((appointment) => appointment.status === 'Pending');
    const upcoming = appointments.filter((appointment) => appointment.status === 'Upcoming');
    const critical = appointments.filter((appointment) => appointment.severity === 'Critical');
    const nonCritical = appointments.filter((appointment) => appointment.severity !== 'Critical');
    const completed = appointments.filter((appointment) => appointment.status === 'Completed');
    const nextAppointment = upcoming[0] || appointments[0] || null;

    return { pending, upcoming, critical, nonCritical, completed, nextAppointment };
  }, [appointments]);

  const addBotMessage = (text, action = null) => {
    setMessages((current) => [...current, { id: current.length + 1, text, sender: 'bot', action }]);
  };

  const buildResponse = async (text) => {
    const lower = text.toLowerCase();

    if (lower.includes('refresh')) {
      const freshAppointments = await loadAppointments();
      return {
        text: `Appointments refreshed. You currently have ${freshAppointments.length} total cases in your dashboard.`,
        action: { label: 'Open Appointments', path: '/doctor/appointments' }
      };
    }

    if (!appointments.length) {
      return {
        text: 'There are no appointments linked to your account yet. Make sure your doctor profile, schedule, and accepting-patient settings are saved.',
        action: { label: 'Open Doctor Settings', path: '/doctor/settings' }
      };
    }

    if (lower.includes('critical') || lower.includes('urgent') || lower.includes('serious')) {
      return {
        text: `Critical patients: ${formatPatientList(appointmentSummary.critical)}. Prioritize these before routine follow-ups.`,
        action: { label: 'Open Appointments', path: '/doctor/appointments' }
      };
    }

    if (lower.includes('pending') || lower.includes('request')) {
      return {
        text: `You have ${appointmentSummary.pending.length} pending appointment requests. ${formatPatientList(appointmentSummary.pending)}`,
        action: { label: 'Review Pending', path: '/doctor/appointments' }
      };
    }

    if (lower.includes('completed') || lower.includes('finished')) {
      return {
        text: `Completed visits: ${appointmentSummary.completed.length}. ${formatPatientList(appointmentSummary.completed)}`,
        action: { label: 'Open Appointments', path: '/doctor/appointments' }
      };
    }

    if (lower.includes('next') || lower.includes('upcoming')) {
      const nextAppointment = appointmentSummary.nextAppointment;
      return {
        text: nextAppointment
          ? `Your next patient is ${nextAppointment.patientName} on ${nextAppointment.date} at ${nextAppointment.time}.`
          : 'No upcoming appointment is scheduled yet.',
        action: { label: 'Open Appointments', path: '/doctor/appointments' }
      };
    }

    if (lower.includes('patient') || lower.includes('today') || lower.includes('schedule') || lower.includes('how many')) {
      return {
        text: `Today you have ${appointments.length} total patients, ${appointmentSummary.upcoming.length} confirmed, ${appointmentSummary.pending.length} pending, and ${appointmentSummary.critical.length} critical. Queue: ${formatPatientList(appointments)}`,
        action: { label: 'Manage Bookings', path: '/doctor/appointments' }
      };
    }

    if (lower.includes('settings') || lower.includes('availability') || lower.includes('slots')) {
      return {
        text: 'Open schedule settings to update specialty, consultation fee, working days, and available slots.',
        action: { label: 'Open Settings', path: '/doctor/settings' }
      };
    }

    return {
      text: 'I can summarize total patients, pending requests, critical cases, completed visits, next appointment, and availability settings. Try asking: "which patients are critical?"',
      action: { label: 'Open Patient List', path: '/doctor/patients' }
    };
  };

  const handleSend = async (event) => {
    event.preventDefault();
    const trimmedInput = input.trim();
    if (!trimmedInput || isThinking) return;

    setMessages((current) => [...current, { id: current.length + 1, text: trimmedInput, sender: 'user' }]);
    setInput('');
    setIsThinking(true);

    try {
      const response = await buildResponse(trimmedInput);
      addBotMessage(response.text, response.action);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn-primary chatbot-toggle"
        aria-label="Open doctor assistant"
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </button>

      {isOpen && (
        <Card className="chatbot-window">
          <div className="chatbot-header">
            <div className="chatbot-avatar">
              <TrendingUp size={20} />
            </div>
            <div>
              <p>Doctor Practice Assistant</p>
              <span>Patients, pending requests, critical queue, and refresh tools</span>
            </div>
          </div>

          <div className="chatbot-quick-actions">
            {quickPrompts.map((prompt) => (
              <button key={prompt} type="button" className="btn btn-ghost" onClick={() => setInput(prompt)}>
                {prompt}
              </button>
            ))}
          </div>

          <div className="chatbot-messages">
            {messages.map((message) => (
              <div key={message.id} className={`chat-row ${message.sender === 'user' ? 'chat-row-user' : ''}`}>
                <div className={`chat-bubble ${message.sender === 'user' ? 'chat-bubble-user' : ''}`}>
                  {message.text}
                  {message.action && (
                    <Button
                      onClick={() => navigate(message.action.path)}
                      variant="ghost"
                      style={{ marginTop: '0.5rem', width: '100%', fontSize: '0.75rem', background: 'var(--bg-primary)' }}
                    >
                      {message.action.label}
                    </Button>
                  )}
                </div>
              </div>
            ))}

            {isThinking && (
              <div className="chat-row">
                <div className="chat-bubble">
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <RefreshCcw size={16} />
                    <span>Reviewing appointments...</span>
                  </div>
                </div>
              </div>
            )}

            {statusMessage && (
              <div className="chat-row">
                <div className="chat-bubble">
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <Users size={16} />
                    <span>{statusMessage}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="chatbot-form">
            <input
              type="text"
              placeholder="Ask about pending or critical patients..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
            <button type="submit" className="btn-primary" aria-label="Send message" disabled={isThinking}>
              <Send size={18} />
            </button>
          </form>
        </Card>
      )}
    </>
  );
};

export default DoctorChatbot;
