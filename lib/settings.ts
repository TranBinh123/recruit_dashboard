// Ngưỡng cảnh báo trễ, lưu trong Postgres. Không có dòng nào thì dùng mặc định.
import { pool } from './db';
import { ALERT_DEFAULTS, AlertSettings } from './domain';

export const ALERT_LIMITS = {
  interviewDays: [1, 60],
  minutesDays: [0, 30],
  submitWorkdays: [0, 30],
} as const;

export async function getAlertSettings(): Promise<AlertSettings> {
  if (!process.env.POSTGRES_URL) return ALERT_DEFAULTS;
  const { rows } = await pool.query<{ interview_days: number; minutes_days: number; submit_workdays: number }>(
    'SELECT interview_days, minutes_days, submit_workdays FROM alert_settings WHERE id = 1',
  );
  const r = rows[0];
  if (!r) return ALERT_DEFAULTS;
  return {
    interviewDays: r.interview_days,
    minutesDays: r.minutes_days,
    submitWorkdays: r.submit_workdays,
  };
}

export async function saveAlertSettings(s: AlertSettings, by: string): Promise<void> {
  await pool.query(
    `INSERT INTO alert_settings (id, interview_days, minutes_days, submit_workdays, updated_by, updated_at)
     VALUES (1, $1, $2, $3, $4, now())
     ON CONFLICT (id) DO UPDATE SET
       interview_days = $1, minutes_days = $2, submit_workdays = $3, updated_by = $4, updated_at = now()`,
    [s.interviewDays, s.minutesDays, s.submitWorkdays, by],
  );
}
