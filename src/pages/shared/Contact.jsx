import React, { useState } from 'react';
import { Button, Card, Input } from '../../components/ui';
import { api } from '../../services/api';

const ContactPage = () => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setStatus('');
    setLoading(true);
    try {
      await api.support.submitTicket({ subject, message });
      setStatus('Support request submitted successfully.');
      setSubject('');
      setMessage('');
    } catch (error) {
      setStatus(error.message || 'Unable to send support request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Support</p>
          <h1>Contact Us</h1>
          <p>Need help with login, bookings, doctor approval, or urgent support? Reach out here.</p>
        </div>
      </header>

      <div className="settings-grid">
        <Card>
          <div className="page-stack">
            <Input label="Support Email" value="support@medcare.com" disabled />
            <Input label="Phone" value="+91 1800-000-111" disabled />
            <Input label="Hours" value="24/7 for urgent support, 9 AM to 7 PM for general help" disabled />
          </div>
        </Card>
        <Card>
          <div className="page-stack">
            <Input label="Subject" placeholder="Login issue / booking issue / doctor approval" value={subject} onChange={(event) => setSubject(event.target.value)} />
            <div className="input-group">
              <label>Message</label>
              <textarea className="input-field" rows="6" placeholder="Describe the issue you need help with..." value={message} onChange={(event) => setMessage(event.target.value)} />
            </div>
            {status && <p className={status.includes('successfully') ? 'form-notice' : 'form-error'}>{status}</p>}
            <Button onClick={handleSubmit} disabled={!subject.trim() || !message.trim() || loading}>
              {loading ? 'Sending...' : 'Send Support Request'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ContactPage;
