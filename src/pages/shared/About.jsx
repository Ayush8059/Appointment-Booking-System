import React from 'react';
import { Card } from '../../components/ui';

const AboutPage = () => (
  <div className="page-stack">
    <header className="page-header">
      <div>
        <p className="eyebrow">About</p>
        <h1>About MedCare</h1>
        <p>MedCare helps patients book doctors, helps doctors manage care, and helps admins keep the platform secure.</p>
      </div>
    </header>

    <div className="settings-grid">
      <Card>
        <h2 style={{ marginBottom: '0.75rem' }}>What we do</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Online doctor discovery, appointment scheduling, symptom triage support, notifications, and secure admin review for medical accounts.</p>
      </Card>
      <Card>
        <h2 style={{ marginBottom: '0.75rem' }}>Why it matters</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Patients get faster access to the right specialist, doctors get a clearer workflow, and admins maintain platform trust with approval and audit tools.</p>
      </Card>
    </div>
  </div>
);

export default AboutPage;
