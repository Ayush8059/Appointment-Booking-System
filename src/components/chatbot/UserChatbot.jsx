import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Calendar, FileText, MessageSquare, Send, X } from 'lucide-react';
import { Button, Card } from '../ui';
import { api } from '../../services/api';

const symptomRules = [
  {
    specialty: 'Cardiologist',
    severity: 'Critical',
    keywords: ['chest', 'heart', 'palpitation', 'breath', 'faint', 'pressure'],
    advice: 'Chest pain, fainting, or breathing difficulty can be urgent. Please contact emergency care if symptoms are severe.'
  },
  {
    specialty: 'Dermatologist',
    severity: 'Medium',
    keywords: ['skin', 'rash', 'acne', 'itch', 'allergy', 'spots'],
    advice: 'A dermatologist can check the rash, allergy, or skin infection and suggest treatment.'
  },
  {
    specialty: 'Pediatrician',
    severity: 'Medium',
    keywords: ['child', 'baby', 'kid', 'pediatric', 'infant'],
    advice: 'A pediatrician is best for child-related symptoms and growth concerns.'
  },
  {
    specialty: 'General Physician',
    severity: 'Low',
    keywords: ['fever', 'cold', 'flu', 'cough', 'headache', 'body pain', 'stomach', 'vomit'],
    advice: 'A general physician can examine common symptoms and refer you further if needed.'
  }
];

const quickPrompts = [
  'I have fever and cough',
  'I have chest pain',
  'Show available doctors',
  'View my bookings'
];

const findReferral = (message, doctors) => {
  const lowerMessage = message.toLowerCase();
  const rule = symptomRules.find((item) => item.keywords.some((keyword) => lowerMessage.includes(keyword))) || symptomRules[3];
  const doctor = doctors.find((item) => item.specialty === rule.specialty) || doctors[0] || null;

  return {
    ...rule,
    doctor,
    slots: doctor?.availability?.slice(0, 3) || []
  };
};

const buildDoctorSearchPath = (referral, symptoms) => {
  const params = new URLSearchParams();
  params.set('specialty', referral.specialty);
  params.set('severity', referral.severity);
  if (symptoms) params.set('symptoms', symptoms);
  if (referral.doctor?.id) params.set('doctorId', referral.doctor.id);
  return `/patient/doctors?${params.toString()}`;
};

const UserChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: 'Hi! Tell me your symptoms and I will suggest the right doctor, available time, and next step.', sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const navigate = useNavigate();
  const user = api.auth.getCurrentUser();

  useEffect(() => {
    api.doctors.getAll()
      .then(setDoctors)
      .catch((error) => setStatusMessage(error.message || 'Unable to load doctor data for assistant.'))
      .finally(() => setLoadingDoctors(false));
  }, []);

  const quickSummary = useMemo(() => {
    if (loadingDoctors) return 'Doctor schedules are loading.';
    if (!doctors.length) return 'No active doctor schedules are available right now.';
    return doctors
      .map((doctor) => `${doctor.specialty}: ${doctor.availability.slice(0, 2).join(', ') || 'schedule pending'}`)
      .join(' | ');
  }, [doctors, loadingDoctors]);

  const addBotMessage = (text, action = null) => {
    setMessages((current) => [...current, { id: current.length + 1, text, sender: 'bot', action }]);
  };

  const buildResponse = async (text) => {
    const lowerText = text.toLowerCase();

    if (lowerText.includes('booking') || lowerText.includes('my booking') || lowerText.includes('bookings')) {
      return {
        text: 'Opening your appointments will show pending, upcoming, and completed visits.',
        action: { label: 'Open My Bookings', path: '/patient/appointments' }
      };
    }

    if (lowerText.includes('book') || lowerText.includes('appointment')) {
      return {
        text: 'You can open the doctor list and I will keep your recommendation ready there.',
        action: { label: 'Open Find Doctors', path: '/patient/doctors' }
      };
    }

    if (lowerText.includes('available') || lowerText.includes('schedule') || lowerText.includes('time')) {
      return {
        text: `Current doctor availability: ${quickSummary}. Tell me your symptoms and I will narrow it down for you.`,
        action: { label: 'Open Find Doctors', path: '/patient/doctors' }
      };
    }

    if (lowerText.includes('help') || lowerText.includes('support')) {
      return {
        text: 'If you need manual help with booking, doctor approval, or availability, contact support from the app.',
        action: { label: 'Contact Support', path: '/contact' }
      };
    }

    const referral = findReferral(text, doctors);
    const slotText = referral.slots.length ? referral.slots.join(', ') : 'schedule not available yet';

    try {
      await api.symptoms.submitReport({
        patientId: user.id,
        symptoms: text,
        suggestedSpecialty: referral.specialty,
        severity: referral.severity,
        recommendation: referral.advice
      });
    } catch (error) {
      setStatusMessage(error.message || 'Unable to save symptom report.');
    }

    if (!referral.doctor) {
      return {
        text: `${referral.advice} I saved your symptom summary, but there is no active ${referral.specialty} schedule available right now.`,
        action: { label: 'Contact Support', path: '/contact' }
      };
    }

    return {
      text: `${referral.advice} Best match: ${referral.doctor.name}, ${referral.specialty}. Priority level: ${referral.severity}. Available slots: ${slotText}. I saved this symptom report for follow-up.`,
      action: { label: `Book ${referral.doctor.name}`, path: buildDoctorSearchPath(referral, text) }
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

  const handleQuickPrompt = (prompt) => {
    setInput(prompt);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn-primary chatbot-toggle"
        aria-label="Open patient assistant"
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </button>

      {isOpen && (
        <Card className="chatbot-window">
          <div className="chatbot-header">
            <div className="chatbot-avatar">
              <Bot size={20} />
            </div>
            <div>
              <p>Patient Symptom Assistant</p>
              <span>Referral, symptom logging, and booking handoff</span>
            </div>
          </div>

          <div className="chatbot-quick-actions">
            {quickPrompts.map((prompt) => (
              <button key={prompt} type="button" className="btn btn-ghost" onClick={() => handleQuickPrompt(prompt)}>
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
                      style={{ marginTop: '0.75rem', width: '100%', fontSize: '0.75rem', padding: '0.5rem', backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)', border: 'none' }}
                    >
                      <Calendar size={14} /> {message.action.label}
                    </Button>
                  )}
                </div>
              </div>
            ))}

            {isThinking && (
              <div className="chat-row">
                <div className="chat-bubble">Checking symptoms and matching the best doctor...</div>
              </div>
            )}

            {statusMessage && (
              <div className="chat-row">
                <div className="chat-bubble">
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <FileText size={16} />
                    <span>{statusMessage}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="chatbot-form">
            <input
              type="text"
              placeholder="Example: fever and cough"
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

export default UserChatbot;
