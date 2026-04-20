import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Stethoscope, User } from 'lucide-react';
import { Button, Card, Input } from '../../components/ui';
import PasswordInput from '../../components/ui/PasswordInput';
import { api } from '../../services/api';

const signupMeta = {
  admin: {
    title: 'Admin Access Setup',
    subtitle: 'Admin accounts stay invite-only so platform controls cannot be self-created from the public app.',
    icon: ShieldCheck,
    loginPath: '/login/admin',
    alternatePath: '/login/patient',
    alternateLabel: 'Patient Login',
    secureSetup: true
  },
  doctor: {
    title: 'Doctor Sign Up',
    subtitle: 'Create a doctor account for approval and clinic onboarding.',
    icon: Stethoscope,
    loginPath: '/login/doctor',
    alternatePath: '/login/doctor',
    alternateLabel: 'Doctor Login'
  },
  patient: {
    title: 'Patient Sign Up',
    subtitle: 'Create your patient account to book doctors and manage appointments.',
    icon: User,
    loginPath: '/login/patient',
    alternatePath: '/login/patient',
    alternateLabel: 'Patient Login'
  }
};

const passwordChecklist = [
  { label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { label: 'One uppercase letter', test: (value) => /[A-Z]/.test(value) },
  { label: 'One lowercase letter', test: (value) => /[a-z]/.test(value) },
  { label: 'One number', test: (value) => /\d/.test(value) },
  { label: 'One special character', test: (value) => /[^A-Za-z0-9]/.test(value) }
];

const Signup = ({ role = 'patient' }) => {
  const currentRole = signupMeta[role] ? role : 'patient';
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: currentRole
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { title, subtitle, icon: RoleIcon, loginPath, alternatePath, alternateLabel, secureSetup } = signupMeta[currentRole];
  const passwordValidation = useMemo(
    () => passwordChecklist.map((rule) => ({ ...rule, passed: rule.test(formData.password) })),
    [formData.password]
  );

  const validatePassword = () => {
    if (secureSetup) return true;
    const failedRule = passwordValidation.find((rule) => !rule.passed);
    if (failedRule) {
      setError(`Password requirement missing: ${failedRule.label}.`);
      return false;
    }
    return true;
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!validatePassword()) return;
    setLoading(true);

    try {
      const result = await api.auth.signup(formData);
      if (result.role === 'doctor') {
        setNotice('Doctor account submitted. Verify your email if required, then wait for admin approval.');
      } else if (result.needsEmailConfirmation) {
        setNotice('Account created. Please check your email to confirm your account before login.');
      } else {
        navigate('/patient', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <Card className="auth-card auth-card-wide">
        <div className="auth-heading">
          <div className="auth-role-icon">
            <RoleIcon size={24} />
          </div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>

        <div className="auth-switch-links">
          <Link to={alternatePath}>{alternateLabel}</Link>
          <Link to={loginPath}>{secureSetup ? 'Admin Login' : 'Already have an account?'}</Link>
        </div>

        {secureSetup ? (
          <div className="auth-form">
            <Card style={{ padding: '1rem', background: 'var(--bg-tertiary)' }}>
              <div className="page-stack" style={{ gap: '0.75rem' }}>
                <h3 style={{ fontSize: '1rem' }}>Secure admin onboarding</h3>
                <p style={{ color: 'var(--text-secondary)' }}>
                  Public admin signup is intentionally disabled. Create the user in Supabase Auth, then promote that
                  profile to `admin` and `active` in the database.
                </p>
                <div className="page-stack" style={{ gap: '0.25rem' }}>
                  <code>1. Authentication -&gt; Users -&gt; Add user</code>
                  <code>2. SQL Editor -&gt; update public.profiles set role = 'admin', status = 'active' ...</code>
                  <code>3. Login from the admin portal</code>
                </div>
              </div>
            </Card>
            <p className="auth-footer">
              Already have an admin account? <Link to={loginPath}>Login here</Link>
            </p>
          </div>
        ) : (
          <>
            <form onSubmit={handleSignup} className="auth-form">
              <Input
                label="Full Name"
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="name@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
              <PasswordInput
                label="Password"
                placeholder="Minimum 8 chars, upper, lower, number, symbol"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />

              <div className="card" style={{ padding: '0.9rem', background: 'var(--bg-tertiary)' }}>
                <div className="page-stack" style={{ gap: '0.4rem' }}>
                  {passwordValidation.map((rule) => (
                    <p key={rule.label} style={{ color: rule.passed ? 'var(--success)' : 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {rule.passed ? 'OK' : '-'} {rule.label}
                    </p>
                  ))}
                </div>
              </div>

              {error && <p className="form-error">{error}</p>}
              {notice && <p className="form-notice">{notice}</p>}

              <Button type="submit" disabled={loading} style={{ width: '100%', padding: '0.875rem', marginTop: '0.5rem' }}>
                {loading ? 'Creating account...' : 'Sign Up'}
              </Button>
            </form>

            <p className="auth-footer">
              Already have an account? <Link to={loginPath}>Login here</Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
};

export default Signup;
