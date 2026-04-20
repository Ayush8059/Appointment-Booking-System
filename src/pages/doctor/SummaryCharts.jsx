import React, { useMemo } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const weekdayLabel = (dateString) => {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString('en-US', { weekday: 'short' });
};

const SummaryCharts = ({ appointments }) => {
  const data = useMemo(() => {
    const grouped = appointments.reduce((accumulator, appointment) => {
      const key = weekdayLabel(appointment.date);
      const bucket = accumulator[key] || { name: key, patients: 0, pending: 0 };
      bucket.patients += 1;
      bucket.pending += appointment.status === 'Pending' ? 1 : 0;
      accumulator[key] = bucket;
      return accumulator;
    }, {});

    return Object.values(grouped);
  }, [appointments]);

  if (!data.length) {
    return <div className="card">No appointment data yet for analytics.</div>;
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
      <div className="card" style={{ height: '350px' }}>
        <h3 style={{ marginBottom: '1.5rem', fontSize: '1rem' }}>Patient Influx</h3>
        <ResponsiveContainer width="100%" height="80%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorPatients" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
            <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="var(--text-tertiary)" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
            <Area type="monotone" dataKey="patients" stroke="var(--accent-primary)" fillOpacity={1} fill="url(#colorPatients)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="card" style={{ height: '350px' }}>
        <h3 style={{ marginBottom: '1.5rem', fontSize: '1rem' }}>Pending Requests</h3>
        <ResponsiveContainer width="100%" height="80%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
            <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="var(--text-tertiary)" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
            <Bar dataKey="pending" fill="var(--warning)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default SummaryCharts;
