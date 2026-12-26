'use client';
import Link from 'next/link';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { LinkPending } from './LinkPending';
import { chartMotion } from './chartMotion';

export interface LateSlice {
  type: string;
  label: string;
  count: number;
  color: string;
  depts?: [string, number][]; // chỉ truyền cho Admin/HR
  href: string;
  active: boolean;
}

const MAX_DEPTS = 8;

function Detail({ active, payload }: { active?: boolean; payload?: { payload: Pick<LateSlice, 'label' | 'count' | 'depts'> }[] }) {
  const s = active ? payload?.[0]?.payload : undefined;
  if (!s) return null;
  const rest = (s.depts?.length ?? 0) - MAX_DEPTS;
  return (
    <div className="chart-tip">
      <strong>{s.label}: {s.count} hồ sơ</strong>
      {s.depts?.slice(0, MAX_DEPTS).map(([name, n]) => <div key={name}><span>{name}</span><b>{n}</b></div>)}
      {rest > 0 && <div><span>và {rest} bộ phận khác</span></div>}
    </div>
  );
}

// Biểu đồ tròn: rê chuột (hoặc chạm) để xem số lượng; bấm chú thích để lọc danh sách bên dưới.
export function LateChart({ slices, late, total }: { slices: LateSlice[]; late: number; total: number }) {
  if (!late) return <div className="empty">Không có hồ sơ trễ hạn</div>;
  // Bỏ href/active khỏi dữ liệu biểu đồ để bấm lọc không làm vòng tròn chạy lại
  const data = slices.map(({ type, label, count, depts, color }) => ({ type, label, count, depts, color }));
  return (
    <div className="late-chart">
      <div className="late-donut">
        <div className="donut-center">
          <b>{late.toLocaleString('vi-VN')}</b>
          <span>trên {total.toLocaleString('vi-VN')} hồ sơ</span>
        </div>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="count" nameKey="label" innerRadius={62} outerRadius={95} paddingAngle={2} {...chartMotion()}>
              {slices.map((s) => <Cell key={s.type} fill={s.color} />)}
            </Pie>
            <Tooltip animationDuration={120} content={<Detail />} wrapperStyle={{ zIndex: 5 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div>
        <p className="stage-title">Trễ ở các giai đoạn</p>
        {slices.map((s) => (
          <Link key={s.type} href={s.href} scroll={false} className={s.active ? 'legend-row active' : 'legend-row'} aria-current={s.active ? 'true' : undefined}>
            <i style={{ background: s.color }} />
            <span>{s.label}<LinkPending /></span>
            <b>{s.count}</b>
          </Link>
        ))}
      </div>
    </div>
  );
}
