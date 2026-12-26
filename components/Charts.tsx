'use client';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { chartMotion } from './chartMotion';

export function TimeChart({ data, color }: { data: { period: string; count: number }[]; color: string }) {
  if (!data.length) return <div className="empty">Chưa có hồ sơ có ngày nhận</div>;
  return (
    <div className="chart-box">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="period" tick={{ fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip animationDuration={120} formatter={(v: number) => [`${v} hồ sơ`, 'Số hồ sơ']} labelFormatter={(l) => `Từ ${l}`} />
          <Line type="monotone" dataKey="count" stroke={color} strokeWidth={2} dot={{ r: 3 }} {...chartMotion()} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const PALETTE = ['#0284c7', '#16a34a', '#f59e0b', '#7c3aed', '#dc2626', '#0d9488', '#64748b'];

export function SourceDonut({ data }: { data: { label: string; count: number }[] }) {
  if (!data.length) return <div className="empty">Chưa có dữ liệu</div>;
  return (
    <div className="chart-box">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="count" nameKey="label" innerRadius={55} outerRadius={85} paddingAngle={2} {...chartMotion()}>
            {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
          </Pie>
          <Tooltip animationDuration={120} formatter={(v: number, n: string) => [`${v} hồ sơ`, n]} />
          <Legend verticalAlign="bottom" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
