import Link from 'next/link';
import { LinkPending } from './LinkPending';
import { monthCells, toIso } from '../lib/stats';
import { withParams } from '../lib/format';
import type { Raw } from '../lib/params';

// Lịch tháng: ngày có ứng viên phỏng vấn được tô vàng nhạt, kèm số người.
export function InterviewCalendar({ days, today, path, params }: {
  days: { date: string; count: number; people: { code: string; name: string; department: string }[] }[];
  today: Date;
  path: string;
  params: Raw;
}) {
  const raw = Array.isArray(params.cal) ? params.cal[0] : params.cal;
  const m = raw?.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  const year = m ? Number(m[1]) : today.getFullYear();
  const month = m ? Number(m[2]) - 1 : today.getMonth();
  const byDate = new Map(days.map((d) => [d.date, d.people]));
  const prefix = toIso(new Date(year, month, 1)).slice(0, 7);
  const total = days.reduce((s, d) => s + (d.date.startsWith(prefix) ? d.count : 0), 0);
  const go = (offset: number) => withParams(path, params, { cal: toIso(new Date(year, month + offset, 1)).slice(0, 7) });
  const todayIso = toIso(today);

  return (
    <>
      <div className="cal-head">
        <Link className="btn ghost" scroll={false} href={go(-1)} aria-label="Tháng trước">←<LinkPending /></Link>
        <strong>Tháng {month + 1}/{year}</strong>
        <Link className="btn ghost" scroll={false} href={go(1)} aria-label="Tháng sau">→<LinkPending /></Link>
      </div>
      <p className="hint">{total ? `${total} lượt phỏng vấn trong tháng. Rê chuột hoặc chạm vào ngày tô vàng để xem ứng viên.` : 'Tháng này chưa có lịch phỏng vấn.'}</p>
      <div className="cal">
        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
        {monthCells(year, month).map((day, i) => {
          if (!day) return <div key={i} />;
          const iso = `${prefix}-${String(day).padStart(2, '0')}`;
          const people = byDate.get(iso);
          const n = people?.length;
          return (
            <div
              key={i}
              className={['cal-day', n ? 'has-pv' : '', iso === todayIso ? 'today' : ''].filter(Boolean).join(' ')}
              tabIndex={n ? 0 : undefined}
              aria-current={iso === todayIso ? 'date' : undefined}
            >
              <span>{day}</span>
              {n ? <small>{n} UV</small> : null}
              {people && (
                // Ba cột đầu mở sang phải, ba cột cuối mở sang trái để không tràn màn hình
                <ul className={['cal-pop', i % 7 < 3 ? 'left' : i % 7 > 3 ? 'right' : 'center'].join(' ')}>
                  {people.map((u) => <li key={u.code}>{u.name} - {u.department || 'Chưa rõ bộ phận'}</li>)}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
