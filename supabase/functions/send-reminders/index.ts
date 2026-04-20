import { createClient } from 'jsr:@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const resendApiKey = Deno.env.get('RESEND_API_KEY');
const senderEmail = Deno.env.get('REMINDER_SENDER_EMAIL') || 'reminders@medcare.com';

const supabase = createClient(supabaseUrl, serviceRoleKey);

const sendEmail = async (to: string, subject: string, html: string) => {
  if (!resendApiKey) {
    console.log('RESEND_API_KEY not set. Skipping real email send.', { to, subject });
    return;
  }

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: senderEmail,
      to: [to],
      subject,
      html
    })
  });
};

const fetchProfiles = async (ids: string[]) => {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  if (!uniqueIds.length) return {};

  const { data, error } = await supabase.from('profiles').select('*').in('id', uniqueIds);
  if (error) throw error;
  return Object.fromEntries((data || []).map((profile) => [profile.id, profile]));
};

Deno.serve(async () => {
  const now = new Date();
  const nextDay = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const { data: appointments, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('status', 'confirmed')
    .gte('appointment_date', now.toISOString().slice(0, 10))
    .lte('appointment_date', nextDay.toISOString().slice(0, 10));

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  const profilesById = await fetchProfiles((appointments || []).flatMap((appointment) => [appointment.patient_id, appointment.doctor_id]));

  for (const appointment of appointments || []) {
    const patient = profilesById[appointment.patient_id];
    const doctor = profilesById[appointment.doctor_id];
    if (!patient?.email || !doctor?.full_name) continue;

    await sendEmail(
      patient.email,
      'MedCare Appointment Reminder',
      `<p>Your appointment with <strong>${doctor.full_name}</strong> is scheduled for ${appointment.appointment_date} at ${String(appointment.appointment_time).slice(0, 5)}.</p>`
    );
  }

  return new Response(JSON.stringify({ sent: (appointments || []).length }), {
    headers: { 'Content-Type': 'application/json' }
  });
});
