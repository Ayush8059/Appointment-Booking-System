import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card } from '../../components/ui';
import PasswordInput from '../../components/ui/PasswordInput';
import { api } from '../../services/api';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await api.auth.updatePassword(password);
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Unable to update password. Please open the latest reset email link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <Card className="auth-card">
        <div className="auth-heading">
          <h1>Set New Password</h1>
          <p>Create a strong password for your MedCare account.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <PasswordInput
            label="New Password"
            placeholder="Minimum 8 chars, upper, lower, number, symbol"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <PasswordInput
            label="Confirm Password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
          {error && <p className="form-error">{error}</p>}
          <Button type="submit" disabled={loading} style={{ width: '100%', padding: '0.875rem' }}>
            {loading ? 'Updating...' : 'Update Password'}
          </Button>
        </form>

        <p className="auth-footer">
          Back to <Link to="/login">Login</Link>
        </p>
      </Card>
    </div>
  );
};

export default ResetPassword;
