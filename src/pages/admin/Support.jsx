import React, { useEffect, useState } from 'react';
import { Button, Card } from '../../components/ui';
import { api } from '../../services/api';

const SupportAdminPage = () => {
  const [tickets, setTickets] = useState([]);
  const [status, setStatus] = useState('');

  const load = async () => {
    try {
      setTickets(await api.support.getAll());
    } catch (error) {
      setStatus(error.message || 'Unable to load support tickets.');
    }
  };

  useEffect(() => {
    api.support.getAll()
      .then(setTickets)
      .catch((error) => setStatus(error.message || 'Unable to load support tickets.'));
  }, []);

  const updateTicket = async (id, nextStatus) => {
    try {
      await api.support.updateStatus(id, nextStatus);
      setStatus('Support ticket updated.');
      load();
    } catch (error) {
      setStatus(error.message || 'Unable to update support ticket.');
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Support Queue</h1>
          <p>Review support issues and move them through the real support workflow.</p>
        </div>
      </header>

      {status && <p className={status.includes('updated') ? 'form-notice' : 'form-error'}>{status}</p>}

      <div className="page-stack">
        {tickets.length ? tickets.map((ticket) => (
          <Card key={ticket.id}>
            <div className="appointment-card">
              <div>
                <h3>{ticket.subject}</h3>
                <p>{ticket.userName} • {ticket.userEmail}</p>
                <small>{new Date(ticket.createdAt).toLocaleString()}</small>
              </div>
              <div className="appointment-meta">
                <span className="status-pill">{ticket.status}</span>
              </div>
            </div>
            <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>{ticket.message}</p>
            <div className="filter-row" style={{ marginTop: '1rem' }}>
              <Button variant="ghost" onClick={() => updateTicket(ticket.id, 'in_progress')}>Mark In Progress</Button>
              <Button onClick={() => updateTicket(ticket.id, 'resolved')}>Mark Resolved</Button>
              <Button variant="ghost" style={{ color: 'var(--danger)' }} onClick={() => updateTicket(ticket.id, 'closed')}>Close</Button>
            </div>
          </Card>
        )) : (
          <Card>No support tickets yet.</Card>
        )}
      </div>
    </div>
  );
};

export default SupportAdminPage;
