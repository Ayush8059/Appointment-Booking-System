import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { Button, Card, Input } from '../../components/ui';
import { api } from '../../services/api';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.auth.resetPassword(email);
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Unable to send reset link. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <Card className="auth-card">
        <div className="auth-heading">
          <h1>Reset Password</h1>
          <p>Enter your account email and we will send a secure reset link.</p>
        </div>

        {submitted ? (
          <div className="success-panel">
            <MailCheck size={40} />
            <h2>Check your inbox</h2>
            <p>
              If {email} is registered, a password reset link has been sent.
            </p>
            <Link to="/login" className="btn btn-primary">Back to Login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <Input
              label="Email Address"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            {error && <p className="form-error">{error}</p>}
            <Button type="submit" style={{ width: '100%', padding: '0.875rem' }}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </Button>
          </form>
        )}

        {!submitted && (
          <p className="auth-footer">
            Remembered your password? <Link to="/login">Login here</Link>
          </p>
        )}
      </Card>
    </div>
  );
};

export default ForgotPassword;
