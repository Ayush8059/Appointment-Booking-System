import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, KeyRound, RefreshCw, ShieldBan, Trash2 } from 'lucide-react';
import { Button, Input } from '../../components/ui';
import { api } from '../../services/api';

const roleOptions = ['all', 'admin', 'doctor', 'patient'];
const statusOptions = ['all', 'active', 'pending', 'blocked'];

const UsersAdminPage = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [status, setStatus] = useState('');

  const load = async () => {
    try {
      setUsers(await api.auth.getUsers());
    } catch (error) {
      setStatus(error.message || 'Unable to load users.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredUsers = useMemo(() => users.filter((user) => {
    const needle = search.trim().toLowerCase();
    const matchesSearch = !needle || [user.id, user.name, user.email, user.phone]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(needle));
    const matchesRole = selectedRole === 'all' || user.role === selectedRole;
    const matchesStatus = selectedStatus === 'all' || user.status === selectedStatus;
    return matchesSearch && matchesRole && matchesStatus;
  }), [search, selectedRole, selectedStatus, users]);

  const changeStatus = async (id, newStatus) => {
    try {
      await api.auth.updateUserStatus(id, newStatus);
      setStatus('User status updated.');
      load();
    } catch (error) {
      setStatus(error.message || 'Unable to update user status.');
    }
  };

  const convertRole = async (user) => {
    const nextRole = user.role === 'patient' ? 'doctor' : 'patient';
    const confirmed = window.confirm(`Convert ${user.name} from ${user.role} to ${nextRole}?`);
    if (!confirmed) return;

    try {
      await api.auth.updateUserRole(user.id, nextRole);
      setStatus(`User converted to ${nextRole}.`);
      load();
    } catch (error) {
      setStatus(error.message || 'Unable to convert user role.');
    }
  };

  const triggerPasswordReset = async (user) => {
    const confirmed = window.confirm(`Send a password reset email to ${user.email}?`);
    if (!confirmed) return;

    try {
      await api.auth.sendPasswordReset(user.email);
      setStatus(`Password reset email sent to ${user.email}.`);
    } catch (error) {
      setStatus(error.message || 'Unable to send password reset email.');
    }
  };

  const removeUser = async (user) => {
    const confirmed = window.confirm(`Remove ${user.name} (${user.email}) from MedCare? This action deletes the account, profile, and related records.`);
    if (!confirmed) return;

    try {
      await api.auth.deleteUser(user.id);
      setStatus('User removed successfully.');
      load();
    } catch (error) {
      setStatus(error.message || 'Unable to remove user.');
    }
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>User Access</h1>
          <p>Search by ID, name, email, or phone, filter by role and status, approve doctors, convert roles, trigger resets, or remove accounts.</p>
        </div>
      </header>

      <div className="admin-filter-grid">
        <Input label="Search users" placeholder="ID, name, email, or phone" value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="input-group">
          <label>Filter by role</label>
          <select className="input-field" value={selectedRole} onChange={(event) => setSelectedRole(event.target.value)}>
            {roleOptions.map((role) => <option key={role} value={role}>{role === 'all' ? 'All roles' : role}</option>)}
          </select>
        </div>
        <div className="input-group">
          <label>Filter by status</label>
          <select className="input-field" value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)}>
            {statusOptions.map((value) => <option key={value} value={value}>{value === 'all' ? 'All statuses' : value}</option>)}
          </select>
        </div>
      </div>

      {status && <p className={status.includes('Unable') ? 'form-error' : 'form-notice'}>{status}</p>}

      <div className="responsive-table card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td>{user.id.slice(0, 8)}...</td>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.phone || '-'}</td>
                <td style={{ textTransform: 'capitalize' }}>{user.role}</td>
                <td><span className="status-pill">{user.status}</span></td>
                <td>
                  <div className="table-actions">
                    {user.status !== 'active' && <Button onClick={() => changeStatus(user.id, 'active')}><CheckCircle2 size={14} /> Approve</Button>}
                    {user.role !== 'admin' && user.status !== 'blocked' && <Button variant="ghost" style={{ color: 'var(--danger)' }} onClick={() => changeStatus(user.id, 'blocked')}><ShieldBan size={14} /> Block</Button>}
                    {user.role !== 'admin' && (
                      <Button variant="ghost" onClick={() => convertRole(user)}>
                        <RefreshCw size={14} /> Convert
                      </Button>
                    )}
                    <Button variant="ghost" onClick={() => triggerPasswordReset(user)}>
                      <KeyRound size={14} /> Reset
                    </Button>
                    {user.role !== 'admin' && (
                      <Button variant="ghost" className="danger-outline-button" onClick={() => removeUser(user)}>
                        <Trash2 size={14} /> Remove
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!filteredUsers.length && (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No users found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsersAdminPage;
