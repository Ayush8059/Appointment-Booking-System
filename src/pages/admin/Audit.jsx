import React, { useEffect, useState } from 'react';
import { Button, Card } from '../../components/ui';
import { api } from '../../services/api';

const AuditAdminPage = () => {
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.admin.getAuditLogs()
      .then(setLogs)
      .catch((error) => setStatus(error.message || 'Unable to load audit logs.'));
  }, []);

  const exportAuditLogs = () => {
    const rows = logs.map((log) => ({
      action: log.action,
      actor: log.actorName,
      targetTable: log.targetTable || 'system',
      targetId: log.targetId || 'n/a',
      createdAt: log.createdAt,
      metadata: JSON.stringify(log.metadata || {})
    }));

    const header = ['action', 'actor', 'targetTable', 'targetId', 'createdAt', 'metadata'];
    const csv = [
      header.join(','),
      ...rows.map((row) => header.map((key) => `"${String(row[key] ?? '').replaceAll('"', '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `medcare-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Audit Center</h1>
          <p>Track sensitive actions, approvals, removals, and system-level changes so admins can review who changed what and when.</p>
        </div>
        <Button onClick={exportAuditLogs} disabled={!logs.length}>Export Audit Logs</Button>
      </header>

      {status && <p className="form-error">{status}</p>}

      <div className="page-stack">
        {logs.length ? logs.map((log) => (
          <Card key={log.id}>
            <div className="appointment-card">
              <div>
                <h3>{log.action}</h3>
                <p>{log.actorName}</p>
                <small>{new Date(log.createdAt).toLocaleString()}</small>
                {Object.keys(log.metadata || {}).length > 0 && (
                  <small style={{ display: 'block', marginTop: '0.4rem', color: 'var(--text-secondary)' }}>
                    {JSON.stringify(log.metadata)}
                  </small>
                )}
              </div>
              <div className="appointment-meta">
                <span className="status-pill">{log.targetTable || 'system'}</span>
                <span className="status-pill" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                  {log.targetId || 'n/a'}
                </span>
              </div>
            </div>
          </Card>
        )) : (
          <Card>No audit logs found yet.</Card>
        )}
      </div>
    </div>
  );
};

export default AuditAdminPage;
