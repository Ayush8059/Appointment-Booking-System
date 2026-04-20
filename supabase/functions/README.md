## Supabase Edge Function: send-reminders

This project includes a reminder function scaffold at:

- `supabase/functions/send-reminders/index.ts`

### What it does

- reads upcoming confirmed appointments
- fetches patient and doctor profile emails/names
- sends reminder emails through Resend when configured

### Required secrets

Set these in Supabase:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `REMINDER_SENDER_EMAIL`

### Deploy

```bash
supabase functions deploy send-reminders
```

### Invoke manually

```bash
supabase functions invoke send-reminders
```

### Schedule

Use Supabase Scheduled Functions or an external cron to invoke this function every 15 or 30 minutes.
