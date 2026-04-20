import React, { useEffect, useState } from 'react';
import { Button, Card, Input } from '../../components/ui';
import { api } from '../../services/api';

const AdminSettingsPage = () => {
  const [failedLogins, setFailedLogins] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.admin.getFailedLoginAttempts()
      .then(setFailedLogins)
      .catch((error) => setStatus(error.message || 'Unable to load failed login activity.'));
  }, []);

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Platform Settings</h1>
          <p>Control support channels, moderation rules, internal alerts, and failed-login monitoring.</p>
        </div>
      </header>

      {status && <p className="form-error">{status}</p>}

      <div className="settings-grid">
        <Card>
          <div className="page-stack">
            <Input label="Support Email" defaultValue="support@medcare.com" />
            <Input label="Emergency Hotline" defaultValue="+91 1800-000-111" />
            <Input label="Escalation Team" defaultValue="Clinical Review Board" />
          </div>
        </Card>
        <Card>
          <div className="page-stack">
            <label className="toggle-row"><span>Email verification required</span><input type="checkbox" defaultChecked /></label>
            <label className="toggle-row"><span>Doctor approval required</span><input type="checkbox" defaultChecked /></label>
            <label className="toggle-row"><span>Critical case alerts</span><input type="checkbox" defaultChecked /></label>
            <label className="toggle-row"><span>Notify admins for failed login spikes</span><input type="checkbox" defaultChecked /></label>
          </div>
        </Card>
      </div>

      <Card>
        <div className="section-heading">
          <div>
            <h2>Recent Failed Login Attempts</h2>
            <p>Use this to spot brute-force behavior, wrong-role attempts, or blocked users still trying to sign in.</p>
          </div>
        </div>
        <div className="responsive-table">
          <table>
            <thead>
              <tr>
                <th>Email</th>
                <th>Role</th>
                <th>Reason</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {failedLogins.length ? failedLogins.map((attempt) => (
                <tr key={attempt.id}>
                  <td>{attempt.email || '-'}</td>
                  <td style={{ textTransform: 'capitalize' }}>{attempt.attempted_role || '-'}</td>
                  <td>{attempt.failure_reason || 'Login failed'}</td>
                  <td>{new Date(attempt.created_at).toLocaleString()}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '1.5rem' }}>No failed login attempts recorded.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="settings-actions">
        <Button>Save Platform Settings</Button>
      </div>
    </div>
  );
};

export default AdminSettingsPage;
