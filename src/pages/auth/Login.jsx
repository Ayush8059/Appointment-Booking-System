import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Stethoscope, User } from 'lucide-react';
import { Button, Card, Input } from '../../components/ui';
import PasswordInput from '../../components/ui/PasswordInput';
import { api } from '../../services/api';

const dashboardPath = {
  admin: '/admin',
  doctor: '/doctor',
  patient: '/patient'
};

const roleMeta = {
  admin: {
    title: 'Admin Login',
    subtitle: 'Access approvals, audit controls, support management, and platform security tools.',
    icon: ShieldCheck,
    signupPath: '/signup/admin',
    helperText: 'Admin access is created manually for security. Use the setup page for instructions.'
  },
  doctor: {
    title: 'Doctor Login',
    subtitle: 'Manage appointments, patient priority, notes, reports, and your working schedule.',
    icon: Stethoscope,
    signupPath: '/signup/doctor',
    helperText: 'Doctor accounts require email verification and admin approval before access is granted.'
  },
  patient: {
    title: 'Patient Login',
    subtitle: 'Book doctors, manage appointments, upload reports, and follow treatment updates.',
    icon: User,
    signupPath: '/signup/patient',
    helperText: 'Use your patient account to book appointments, view doctor notes, and manage reports.'
  }
};

const roleAccessLinks = {
  admin: [
    { label: 'Patient Portal', path: '/login/patient' },
    { label: 'Doctor Portal', path: '/login/doctor' }
  ],
  doctor: [
    { label: 'Doctor Sign Up', path: '/signup/doctor' },
    { label: 'Patient Portal', path: '/login/patient' }
  ],
  patient: [
    { label: 'Patient Sign Up', path: '/signup/patient' },
    { label: 'Doctor Portal', path: '/login/doctor' }
  ]
};

const Login = ({ role = 'patient' }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const currentRole = roleMeta[role] ? role : 'patient';
  const { title, subtitle, icon: RoleIcon, signupPath, helperText } = roleMeta[currentRole];
  const accessLinks = roleAccessLinks[currentRole];

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await api.auth.login(email, password, currentRole);
      navigate(dashboardPath[user.role] || '/patient', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email, password, or selected role.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <Card className="auth-card">
        <div className="auth-heading">
          <div className="auth-role-icon">
            <RoleIcon size={24} />
          </div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>

        <div className="auth-switch-links" aria-label="Portal navigation">
          {accessLinks.map((link) => (
            <Link key={link.path} to={link.path}>{link.label}</Link>
          ))}
        </div>

        <form onSubmit={handleLogin} className="auth-form">
          <Input
            label="Email Address"
            type="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <PasswordInput
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>

          {error && <p className="form-error">{error}</p>}

          <Button type="submit" disabled={loading} style={{ width: '100%', padding: '0.875rem' }}>
            {loading ? 'Logging in...' : 'Login'}
          </Button>
        </form>

        <p className="auth-footer" style={{ marginBottom: '0.5rem' }}>{helperText}</p>
        <p className="auth-footer">
          {currentRole === 'admin'
            ? <>Need admin access? <Link to={signupPath}>Open secure setup</Link></>
            : <>Need a new {currentRole} account? <Link to={signupPath}>Create account</Link></>}
        </p>
      </Card>
    </div>
  );
};

export default Login;
