import { isSupabaseConfigured, supabase } from './supabaseClient';

const SESSION_KEY = 'medcare_session_user';
const NOTIFICATION_READ_KEY = 'medcare_read_notifications';
const NOTIFICATION_SENT_KEY = 'medcare_sent_notifications';

const safeParse = (value, fallback) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const readLocalNotifications = () => safeParse(localStorage.getItem(NOTIFICATION_READ_KEY), {});
const writeLocalNotifications = (value) => localStorage.setItem(NOTIFICATION_READ_KEY, JSON.stringify(value));
const readSentNotifications = () => safeParse(localStorage.getItem(NOTIFICATION_SENT_KEY), {});
const writeSentNotifications = (value) => localStorage.setItem(NOTIFICATION_SENT_KEY, JSON.stringify(value));
const normalizeEmail = (email) => email.trim().toLowerCase();
const normalizeTimeValue = (value) => String(value || '').trim().slice(0, 5);
const roleLabels = {
  admin: 'admin',
  doctor: 'doctor',
  patient: 'patient'
};

const requireSupabase = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.');
  }
};

const formatSupabaseError = (error, fallbackMessage) => {
  if (!error) return fallbackMessage;
  const message = error.message || error.error_description || error.details || fallbackMessage;

  if (message.includes('new row violates row-level security policy')) {
    return 'Permission denied by Supabase security policy. Check your RLS rules for this action.';
  }

  if (message.includes('Could not find')) {
    return 'Supabase schema mismatch. Refresh your SQL setup or table policies.';
  }

  return message;
};

const toTitleStatus = (status = 'pending') => {
  const map = {
    pending: 'Pending',
    confirmed: 'Upcoming',
    completed: 'Completed',
    cancelled: 'Cancelled'
  };
  return map[status] || status;
};

const toDbAppointmentStatus = (status = 'Pending') => {
  const map = {
    Pending: 'pending',
    Upcoming: 'confirmed',
    Completed: 'completed',
    Cancelled: 'cancelled'
  };
  return map[status] || status.toLowerCase();
};

const toTitleSeverity = (severity = 'low') => severity.charAt(0).toUpperCase() + severity.slice(1);

const formatTimeLabel = (value) => {
  const normalized = normalizeTimeValue(value);
  if (!normalized) return '';
  const [hourText = '00', minuteText = '00'] = normalized.split(':');
  const hour = Number(hourText);
  if (Number.isNaN(hour)) return normalized;
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${String(displayHour).padStart(2, '0')}:${minuteText} ${period}`;
};

const setSessionUser = (profile) => {
  const sessionUser = {
    id: profile.id,
    name: profile.full_name || profile.name,
    email: profile.email,
    role: profile.role,
    status: profile.status
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  return sessionUser;
};

const getRoleMismatchMessage = (actualRole, expectedRole) => {
  const actual = roleLabels[actualRole] || 'different';
  const expected = roleLabels[expectedRole] || 'selected';
  if (actual === expected) return 'Selected role does not match this account.';
  return `This email is already registered as a ${actual} account. One email can only be linked to one portal right now, so please use the ${actual} login page or create a separate ${expected} account with a different email.`;
};

const isExistingAccountSignup = (data) => {
  const identities = data?.user?.identities;
  return Array.isArray(identities) && identities.length === 0;
};

const recordFailedLoginAttempt = async (email, role, reason) => {
  if (!supabase) return;

  try {
    await supabase.rpc('log_failed_login_attempt', {
      attempt_email: normalizeEmail(email),
      attempted_role: role || null,
      failure_reason: reason || null
    });
  } catch {
    // Ignore telemetry failures so login UX is not blocked.
  }
};

const getProfile = async (userId) => {
  requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw new Error(formatSupabaseError(error, 'Unable to load profile.'));
  return data;
};

const getProfilesByIds = async (ids) => {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  if (!uniqueIds.length) return {};

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .in('id', uniqueIds);

  if (error) throw new Error(formatSupabaseError(error, 'Unable to load related profiles.'));
  return Object.fromEntries((data || []).map((profile) => [profile.id, profile]));
};

const mapDoctor = (doctorRow, profile) => ({
  id: doctorRow.id,
  name: profile?.full_name || 'Doctor',
  specialty: doctorRow.specialty || 'General Physician',
  rating: null,
  reviews: null,
  image: profile?.avatar_url || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400',
  availability: (doctorRow.available_slots || []).map((slot) => formatTimeLabel(slot)),
  availableSlots: doctorRow.available_slots || [],
  availableDays: doctorRow.available_days || [],
  breakStart: doctorRow.break_start || '',
  breakEnd: doctorRow.break_end || '',
  breakLabel: doctorRow.break_start && doctorRow.break_end
    ? `${formatTimeLabel(doctorRow.break_start)} - ${formatTimeLabel(doctorRow.break_end)}`
    : '',
  experience: `${doctorRow.experience_years || 0} years`,
  experienceYears: doctorRow.experience_years || 0,
  about: doctorRow.about || 'Profile details not added yet.',
  fee: doctorRow.consultation_fee || 0,
  isAcceptingPatients: doctorRow.is_accepting_patients ?? true
});

const mapAppointment = (row, profilesById = {}) => ({
  id: row.id,
  doctorId: row.doctor_id,
  patientId: row.patient_id,
  doctorName: profilesById[row.doctor_id]?.full_name || 'Doctor',
  patientName: profilesById[row.patient_id]?.full_name || 'Patient',
  date: row.appointment_date,
  time: String(row.appointment_time || '').slice(0, 5),
  status: toTitleStatus(row.status),
  type: row.appointment_type || 'Consultation',
  severity: toTitleSeverity(row.severity || 'low'),
  symptoms: row.reason || '',
  notes: row.doctor_notes || ''
});

const fetchAppointments = async (filters = {}) => {
  requireSupabase();
  let query = supabase.from('appointments').select('*');
  Object.entries(filters).forEach(([column, value]) => {
    query = query.eq(column, value);
  });
  const { data, error } = await query.order('appointment_date', { ascending: true }).order('appointment_time', { ascending: true });

  if (error) throw new Error(formatSupabaseError(error, 'Unable to load appointments.'));

  const profilesById = await getProfilesByIds((data || []).flatMap((row) => [row.patient_id, row.doctor_id]));
  return (data || []).map((row) => mapAppointment(row, profilesById));
};

const authApi = {
  login: async (email, password, role) => {
    requireSupabase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(email),
      password
    });

    if (error) {
      const message = formatSupabaseError(error, 'Unable to log in.');
      await recordFailedLoginAttempt(email, role, message);
      throw new Error(message);
    }

    const profile = await getProfile(data.user.id);
    if (profile.role !== role) {
      await supabase.auth.signOut();
      localStorage.removeItem(SESSION_KEY);
      const message = getRoleMismatchMessage(profile.role, role);
      await recordFailedLoginAttempt(email, role, message);
      throw new Error(message);
    }
    if (profile.status !== 'active') {
      await supabase.auth.signOut();
      localStorage.removeItem(SESSION_KEY);
      const message = profile.status === 'pending' ? 'Your doctor account is waiting for admin approval.' : 'This account is blocked.';
      await recordFailedLoginAttempt(email, role, message);
      throw new Error(message);
    }

    return setSessionUser(profile);
  },
  signup: async (userData) => {
    requireSupabase();
    const role = userData.role === 'doctor' ? 'doctor' : 'patient';
    const { data, error } = await supabase.auth.signUp({
      email: normalizeEmail(userData.email),
      password: userData.password,
      options: {
        data: {
          full_name: userData.name.trim(),
          role
        },
        emailRedirectTo: `${window.location.origin}/login/${role}`
      }
    });

    if (error) throw new Error(formatSupabaseError(error, 'Unable to create account.'));

    if (isExistingAccountSignup(data)) {
      throw new Error(
        role === 'doctor'
          ? 'This email is already used by an existing account, likely as a patient. Doctor and patient access cannot share the same email in the current setup. Please log in through the existing portal or sign up for doctor access with a different email.'
          : 'This email is already used by an existing account. Please log in instead or use a different email.'
      );
    }

    if (role === 'patient' && data.session?.user) {
      const profile = await getProfile(data.session.user.id);
      setSessionUser(profile);
    }

    if (role === 'doctor' && data.session) {
      await supabase.auth.signOut();
      localStorage.removeItem(SESSION_KEY);
    }

    return {
      email: data.user?.email || userData.email,
      role,
      status: role === 'doctor' ? 'pending' : 'active',
      needsEmailConfirmation: !data.session
    };
  },
  logout: async () => {
    if (supabase) await supabase.auth.signOut();
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.setItem('medcare_logged_out_at', String(Date.now()));
  },
  resetPassword: async (email) => {
    requireSupabase();
    const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), {
      redirectTo: `${window.location.origin}/reset-password`
    });
    if (error) throw new Error(formatSupabaseError(error, 'Unable to send reset email.'));
  },
  updatePassword: async (password) => {
    requireSupabase();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(formatSupabaseError(error, 'Unable to update password.'));
  },
  restoreSession: async () => {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }

    try {
      const profile = await getProfile(data.session.user.id);
      if (profile.status !== 'active') {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return setSessionUser(profile);
    } catch {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
  },
  getCurrentUser: () => safeParse(localStorage.getItem(SESSION_KEY), null),
  getCurrentProfile: async () => {
    const currentUser = authApi.getCurrentUser();
    if (!currentUser) return null;
    const profile = await getProfile(currentUser.id);
    return {
      id: profile.id,
      name: profile.full_name || '',
      email: profile.email || '',
      role: profile.role,
      status: profile.status,
      phone: profile.phone || '',
      avatarUrl: profile.avatar_url || ''
    };
  },
  updateProfile: async ({ name, phone, avatarUrl }) => {
    requireSupabase();
    const { error } = await supabase.rpc('update_my_profile', {
      new_full_name: name || null,
      new_phone: phone || null,
      new_avatar_url: avatarUrl || null
    });
    if (error) throw new Error(formatSupabaseError(error, 'Unable to save profile settings.'));

    const currentUser = authApi.getCurrentUser();
    if (currentUser) {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ ...currentUser, name: name || currentUser.name }));
    }
  },
  getUsers: async () => {
    requireSupabase();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(formatSupabaseError(error, 'Unable to load users.'));
    return (data || []).map((profile) => ({
      id: profile.id,
      name: profile.full_name,
      email: profile.email,
      phone: profile.phone || '',
      role: profile.role,
      status: profile.status,
      createdAt: profile.created_at
    }));
  },
  updateUserStatus: async (id, status) => {
    requireSupabase();
    const { error } = await supabase.rpc('admin_set_user_status', {
      target_user: id,
      new_status: status
    });
    if (error) throw new Error(formatSupabaseError(error, 'Unable to update user status.'));
  },
  deleteUser: async (id) => {
    requireSupabase();
    const { error } = await supabase.rpc('admin_delete_user', {
      target_user: id
    });
    if (error) throw new Error(formatSupabaseError(error, 'Unable to remove user.'));
  },
  updateUserRole: async (id, role) => {
    requireSupabase();
    const { error } = await supabase.rpc('admin_set_user_role', {
      target_user: id,
      new_role: role
    });
    if (error) throw new Error(formatSupabaseError(error, 'Unable to update user role.'));
  },
  sendPasswordReset: async (email) => {
    await authApi.resetPassword(email);
  }
};

const doctorApi = {
  getAll: async () => {
    requireSupabase();
    const { data, error } = await supabase
      .from('doctors')
      .select('*')
      .eq('is_accepting_patients', true)
      .order('specialty', { ascending: true });

    if (error) throw new Error(formatSupabaseError(error, 'Unable to load doctors.'));
    const profilesById = await getProfilesByIds((data || []).map((doctor) => doctor.id));
    return (data || [])
      .filter((doctor) => profilesById[doctor.id]?.status === 'active')
      .map((doctor) => mapDoctor(doctor, profilesById[doctor.id]));
  },
  getById: async (id) => {
    requireSupabase();
    const { data, error } = await supabase.from('doctors').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(formatSupabaseError(error, 'Unable to load doctor.'));
    if (!data) return null;
    const profile = await getProfile(id);
    return mapDoctor(data, profile);
  },
  getMine: async () => {
    const currentUser = authApi.getCurrentUser();
    requireSupabase();
    const { data, error } = await supabase.from('doctors').select('*').eq('id', currentUser.id).maybeSingle();
    if (error) throw new Error(formatSupabaseError(error, 'Unable to load doctor settings.'));
    return data;
  },
  saveMine: async (payload) => {
    const currentUser = authApi.getCurrentUser();
    requireSupabase();
    const { error } = await supabase.from('doctors').upsert({
      id: currentUser.id,
      specialty: payload.specialty,
      experience_years: Number(payload.experienceYears) || 0,
      about: payload.about,
      consultation_fee: Number(payload.consultationFee) || 0,
      available_days: payload.availableDays,
      available_slots: (payload.availableSlots || []).map((slot) => normalizeTimeValue(slot)).filter(Boolean),
      break_start: payload.breakStart ? normalizeTimeValue(payload.breakStart) : null,
      break_end: payload.breakEnd ? normalizeTimeValue(payload.breakEnd) : null,
      is_accepting_patients: payload.isAcceptingPatients
    });
    if (error) throw new Error(formatSupabaseError(error, 'Unable to save doctor schedule.'));
  }
};

const appointmentApi = {
  getAll: async () => fetchAppointments(),
  getForUser: async (userId) => fetchAppointments({ patient_id: userId }),
  getForDoctor: async (doctorId) => fetchAppointments({ doctor_id: doctorId }),
  book: async (appointmentData) => {
    requireSupabase();
    const { data, error } = await supabase
      .from('appointments')
      .insert({
        doctor_id: appointmentData.doctorId,
        patient_id: appointmentData.patientId,
        appointment_date: appointmentData.date,
        appointment_time: appointmentData.time,
        appointment_type: appointmentData.type || 'Consultation',
        reason: appointmentData.symptoms || appointmentData.reason || null,
        status: 'pending',
        severity: (appointmentData.severity || 'low').toLowerCase()
      })
      .select('*')
      .single();

    if (error) throw new Error(formatSupabaseError(error, 'Unable to book appointment.'));
    const profilesById = await getProfilesByIds([data.patient_id, data.doctor_id]);
    return mapAppointment(data, profilesById);
  },
  updateStatus: async (id, status) => {
    requireSupabase();
    const { data, error } = await supabase
      .from('appointments')
      .update({ status: toDbAppointmentStatus(status) })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new Error(formatSupabaseError(error, 'Unable to update appointment status.'));
    const profilesById = await getProfilesByIds([data.patient_id, data.doctor_id]);
    return mapAppointment(data, profilesById);
  },
  updateNotes: async (id, notes) => {
    requireSupabase();
    const { data, error } = await supabase
      .from('appointments')
      .update({ doctor_notes: notes })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new Error(formatSupabaseError(error, 'Unable to save doctor notes.'));
    const profilesById = await getProfilesByIds([data.patient_id, data.doctor_id]);
    return mapAppointment(data, profilesById);
  },
  reschedule: async (id, { date, time }) => {
    requireSupabase();
    const { data, error } = await supabase
      .from('appointments')
      .update({
        appointment_date: date,
        appointment_time: time,
        status: 'pending'
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new Error(formatSupabaseError(error, 'Unable to reschedule appointment. Update the appointment RLS policy if patients should be allowed to modify their bookings.'));
    const profilesById = await getProfilesByIds([data.patient_id, data.doctor_id]);
    return mapAppointment(data, profilesById);
  },
  cancel: async (id) => {
    return appointmentApi.updateStatus(id, 'Cancelled');
  }
};

const symptomApi = {
  submitReport: async ({ patientId, symptoms, suggestedSpecialty, severity, recommendation }) => {
    requireSupabase();
    const { data, error } = await supabase
      .from('symptom_reports')
      .insert({
        patient_id: patientId,
        symptoms,
        suggested_specialty: suggestedSpecialty,
        severity: severity.toLowerCase(),
        recommendation
      })
      .select('*')
      .single();

    if (error) throw new Error(formatSupabaseError(error, 'Unable to save symptom report.'));
    return data;
  }
};

const notificationApi = {
  getPermissionStatus: () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission),
  requestPermission: async () => {
    if (typeof Notification === 'undefined') {
      throw new Error('Browser notifications are not supported in this browser.');
    }
    const result = await Notification.requestPermission();
    return result;
  },
  syncBrowserReminders: async (user) => {
    if (!user || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const sentMap = readSentNotifications();
    const now = Date.now();
    const appointments = user.role === 'doctor'
      ? await appointmentApi.getForDoctor(user.id)
      : await appointmentApi.getForUser(user.id);

    appointments.forEach((appointment) => {
      const appointmentTime = new Date(`${appointment.date}T${appointment.time}:00`).getTime();
      const leadTimeMs = user.role === 'patient' ? 30 * 60 * 1000 : 5 * 60 * 1000;
      const notificationMoment = appointmentTime - leadTimeMs;
      const notificationKey = `${user.role}-${appointment.id}-${leadTimeMs}`;

      if (sentMap[notificationKey]) return;
      if (appointment.status !== 'Upcoming') return;

      if (notificationMoment <= now) {
        new Notification(
          user.role === 'patient' ? 'Appointment Reminder' : 'Consultation Reminder',
          {
            body: user.role === 'patient'
              ? `${appointment.doctorName} at ${appointment.time} on ${appointment.date}.`
              : `${appointment.patientName} at ${appointment.time} on ${appointment.date}.`
          }
        );
        sentMap[notificationKey] = true;
      } else {
        const delay = Math.min(notificationMoment - now, 2147483647);
        window.setTimeout(() => {
          new Notification(
            user.role === 'patient' ? 'Appointment Reminder' : 'Consultation Reminder',
            {
              body: user.role === 'patient'
                ? `${appointment.doctorName} starts at ${appointment.time}.`
                : `${appointment.patientName} starts at ${appointment.time}.`
            }
          );
          const nextSentMap = readSentNotifications();
          nextSentMap[notificationKey] = true;
          writeSentNotifications(nextSentMap);
        }, delay);
      }
    });

    writeSentNotifications(sentMap);
  },
  getReminderCandidates: async () => {
    const appointments = await appointmentApi.getAll();
    return appointments.filter((appointment) => appointment.status === 'Upcoming');
  },
  getForUser: async (user) => {
    if (!user) return [];
    const readMap = readLocalNotifications();

    if (user.role === 'admin') {
      const users = await authApi.getUsers();
      return users
        .filter((item) => item.role === 'doctor' && item.status === 'pending')
        .map((item) => ({
          id: `doctor-review-${item.id}`,
          title: 'Doctor approval required',
          message: `${item.name} is waiting for admin approval.`,
          href: '/admin/users',
          createdAt: item.createdAt || new Date().toISOString(),
          read: Boolean(readMap[`doctor-review-${item.id}`])
        }));
    }

    const appointments = user.role === 'doctor'
      ? await appointmentApi.getForDoctor(user.id)
      : await appointmentApi.getForUser(user.id);

    return appointments
      .map((appointment) => {
        if (user.role === 'doctor') {
          if (appointment.status === 'Pending') {
            return {
              id: `appointment-${appointment.id}`,
              title: 'New appointment request',
              message: `${appointment.patientName} requested ${appointment.type} at ${appointment.time} on ${appointment.date}.`,
              href: '/doctor/appointments',
              createdAt: appointment.date,
              read: Boolean(readMap[`appointment-${appointment.id}`])
            };
          }
          if (appointment.severity === 'Critical') {
            return {
              id: `critical-${appointment.id}`,
              title: 'Critical patient priority',
              message: `${appointment.patientName} is marked critical. Review this case first.`,
              href: '/doctor/patients',
              createdAt: appointment.date,
              read: Boolean(readMap[`critical-${appointment.id}`])
            };
          }
          return null;
        }

        if (appointment.status === 'Upcoming') {
          return {
            id: `upcoming-${appointment.id}`,
            title: 'Appointment confirmed',
            message: `${appointment.doctorName} is scheduled for ${appointment.date} at ${appointment.time}.`,
            href: '/patient/appointments',
            createdAt: appointment.date,
            read: Boolean(readMap[`upcoming-${appointment.id}`])
          };
        }
        if (appointment.status === 'Pending') {
          return {
            id: `pending-${appointment.id}`,
            title: 'Appointment under review',
            message: `${appointment.doctorName} has not confirmed your booking yet.`,
            href: '/patient/appointments',
            createdAt: appointment.date,
            read: Boolean(readMap[`pending-${appointment.id}`])
          };
        }
        return null;
      })
      .filter(Boolean);
  },
  markAsRead: async (id) => {
    const readMap = readLocalNotifications();
    readMap[id] = true;
    writeLocalNotifications(readMap);
  },
  markAllAsRead: async (ids) => {
    const readMap = readLocalNotifications();
    ids.forEach((id) => { readMap[id] = true; });
    writeLocalNotifications(readMap);
  }
};

const adminApi = {
  getAuditLogs: async () => {
    requireSupabase();
    const { data, error } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(formatSupabaseError(error, 'Unable to load audit logs.'));
    const profilesById = await getProfilesByIds((data || []).map((item) => item.actor_id));
    return (data || []).map((item) => ({
      id: item.id,
      action: item.action,
      targetTable: item.target_table,
      targetId: item.target_id,
      actorName: profilesById[item.actor_id]?.full_name || 'System',
      createdAt: item.created_at,
      metadata: item.metadata || {}
    }));
  },
  getFailedLoginAttempts: async () => {
    requireSupabase();
    const { data, error } = await supabase
      .from('failed_login_attempts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw new Error(formatSupabaseError(error, 'Unable to load failed login attempts.'));
    return data || [];
  }
};

const supportApi = {
  submitTicket: async ({ subject, message }) => {
    const currentUser = authApi.getCurrentUser();
    requireSupabase();
    const { data, error } = await supabase
      .from('support_tickets')
      .insert({
        user_id: currentUser.id,
        subject,
        message,
        status: 'open'
      })
      .select('*')
      .single();

    if (error) throw new Error(formatSupabaseError(error, 'Unable to send support request.'));
    return data;
  },
  getAll: async () => {
    requireSupabase();
    const { data, error } = await supabase
      .from('support_tickets')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(formatSupabaseError(error, 'Unable to load support requests.'));
    const profilesById = await getProfilesByIds((data || []).map((ticket) => ticket.user_id));
    return (data || []).map((ticket) => ({
      id: ticket.id,
      subject: ticket.subject,
      message: ticket.message,
      status: ticket.status,
      createdAt: ticket.created_at,
      userName: profilesById[ticket.user_id]?.full_name || 'Unknown user',
      userEmail: profilesById[ticket.user_id]?.email || ''
    }));
  },
  updateStatus: async (ticketId, status) => {
    requireSupabase();
    const { error } = await supabase.rpc('admin_update_support_ticket', {
      ticket_id: ticketId,
      new_status: status
    });
    if (error) throw new Error(formatSupabaseError(error, 'Unable to update support ticket status.'));
  }
};

const reportApi = {
  uploadForAppointment: async ({ appointmentId, patientId, doctorId, file }) => {
    requireSupabase();
    const extension = file.name.includes('.') ? file.name.split('.').pop() : 'bin';
    const filePath = `${patientId}/${appointmentId}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from('reports')
      .upload(filePath, file, { upsert: false, contentType: file.type || 'application/octet-stream' });

    if (uploadError) throw new Error(formatSupabaseError(uploadError, 'Unable to upload report file.'));

    const { data, error } = await supabase
      .from('reports')
      .insert({
        appointment_id: appointmentId,
        patient_id: patientId,
        doctor_id: doctorId,
        file_name: file.name,
        file_path: filePath,
        content_type: file.type || 'application/octet-stream'
      })
      .select('*')
      .single();

    if (error) throw new Error(formatSupabaseError(error, 'Unable to save report metadata.'));
    return data;
  },
  getForAppointment: async (appointmentId) => {
    requireSupabase();
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .eq('appointment_id', appointmentId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(formatSupabaseError(error, 'Unable to load reports.'));

    return Promise.all((data || []).map(async (report) => {
      const { data: signed } = await supabase.storage.from('reports').createSignedUrl(report.file_path, 60 * 60);
      return {
        id: report.id,
        name: report.file_name,
        contentType: report.content_type,
        createdAt: report.created_at,
        url: signed?.signedUrl || ''
      };
    }));
  }
};

export const api = {
  auth: authApi,
  doctors: doctorApi,
  appointments: appointmentApi,
  symptoms: symptomApi,
  notifications: notificationApi,
  admin: adminApi,
  support: supportApi,
  reports: reportApi
};
