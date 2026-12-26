import { notFound } from 'next/navigation';
import { AlarmClock, Briefcase, Building2, CalendarDays, FileText, Filter, Gauge, Share2, TrendingUp, Users } from 'lucide-react';
import { SectionTitle } from '../../../components/SectionTitle';
import Link from 'next/link';
import { getCurrentUser } from '../../../lib/auth';
import { scopeCandidates } from '../../../lib/rbac';
import { getSnapshot } from '../../../lib/store';
import type { CSSProperties } from 'react';
import { OBJECT_COLORS, OBJECT_LABELS, FUNNEL } from '../../../lib/domain';
import { getAlertSettings } from '../../../lib/settings';
import { objectFromSlug, SLUG, filtersFromParams, stageFromParam, Raw } from '../../../lib/params';
import { applyFilters, funnel, kpis, timeSeries, countBy, byPosition, calendar, keyMetrics, delayed, positionLabels } from '../../../lib/stats';
import { reachedStage, stageIndex, todayVN } from '../../../lib/candidate';
import { recordAudit } from '../../../lib/audit';
import { fmtDate, fmtDateTime, fmtInt, fmtPct, fmtDays, withParams } from '../../../lib/format';
import { lateQuery, lateReport } from '../../../lib/late';
import { LateStats } from '../../../components/LateStats';
import { FilterBar } from '../../../components/FilterBar';
import { TimeChart, SourceDonut } from '../../../components/Charts';

export const dynamic = 'force-dynamic';

export default async function ObjectDashboard({ params, searchParams }: { params: Promise<{ object: string }>; searchParams: Promise<Raw> }) {
  const { object: slug } = await params;
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) return <div className="card"><h3>Chưa đăng nhập</h3><p>Cần cấu hình Google OAuth để xem dữ liệu.</p></div>;

  const object = objectFromSlug(slug);
  if (!object) notFound();
  const color = OBJECT_COLORS[object];
  const snap = await getSnapshot();
  const today = todayVN();

  const scoped = scopeCandidates(user, snap.candidates).filter((c) => c.object === object);
  const f = filtersFromParams(sp, object);
  const list = applyFilters(scoped, f);
  await recordAudit(user.email, 'view_dashboard', `${OBJECT_LABELS[object]} ${JSON.stringify({ ...sp })}`);

  const k = kpis(list);
  const fun = funnel(list, object);
  const series = timeSeries(list, 'week');
  const sources = countBy(list, (c) => c.source);
  const depts = countBy(list, (c) => c.department);
  const positions = byPosition(list);
  const cal = calendar(list);
  const m = keyMetrics(list);
  const settings = await getAlertSettings();
  const late = delayed(list, today, settings);
  const lateQ = lateQuery(sp);
  const report = lateReport(list, today, settings, lateQ);
  const stage = stageFromParam(Array.isArray(sp.stage) ? sp.stage[0] : sp.stage);
  const stageNames = stage
    ? list.filter((c) => stageIndex(reachedStage(c)) >= stageIndex(stage)).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
    : [];

  const options = {
    departments: [...new Set(scoped.map((c) => c.department).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')),
    positions: [...positionLabels(scoped).values()].sort((a, b) => a.localeCompare(b, 'vi')),
    sources: [...new Set(scoped.map((c) => c.source).filter(Boolean))].sort(),
  };
  const path = `/o/${slug}`;
  const style = { ['--obj' as string]: color } as CSSProperties;
  const maxFun = Math.max(1, ...fun.map((x) => x.count));
  const maxDept = Math.max(1, ...depts.map((x) => x.count));
  const maxPos = Math.max(1, ...positions.map((x) => x.count));

  return (
    <div style={style}>
      <div className="meta">
        <span className="live">Cập nhật lần cuối: {fmtDateTime(snap.syncedAt)}</span>
        <span>Mốc phễu: {FUNNEL[object].join(' → ')}</span>
      </div>

      <FilterBar
        basePath={path}
        values={{ from: sp.from as string, to: sp.to as string, department: sp.department as string, position: sp.position as string, source: sp.source as string }}
        options={options}
        hidden={{ stage: stage, ltype: lateQ.type }}
      />

      <div className="grid-kpi">
        <Kpi label="Tổng hồ sơ" value={fmtInt(k.total)} sub={`Đang xử lý: ${fmtInt(k.inProgress)}`} />
        <Kpi label="Đã phỏng vấn" value={fmtInt(k.interviewed)} sub={k.total ? `${fmtPct(k.interviewed / k.total)} tổng hồ sơ` : ''} />
        <Kpi label="Nhận việc" value={fmtInt(k.hired)} sub={k.total ? `${fmtPct(k.hired / k.total, 1)} tổng hồ sơ` : ''} />
        <Kpi label="Bị từ chối" value={fmtInt(k.rejected)} sub={`Rút hồ sơ: ${fmtInt(k.withdrawn)}`} />
      </div>

      <div className="grid-2">
        <section className="card">
          <SectionTitle icon={Filter}>Phễu tuyển dụng</SectionTitle>
          <p className="hint">Bấm vào một mốc để xem danh sách ứng viên đã đạt mốc đó.</p>
          {fun.map((row) => (
            <Link key={row.stage} href={withParams(path, sp, { stage: row.stage })} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="funnel-row">
                <span>{row.stage}</span>
                <div className="funnel-bar"><span style={{ width: `${(row.count / maxFun) * 100}%` }} /></div>
                <span>{fmtInt(row.count)} · {fmtPct(row.pct, 1)}</span>
              </div>
            </Link>
          ))}
          {!k.total && <div className="empty">Không có hồ sơ theo bộ lọc</div>}
        </section>

        <section className="card">
          <SectionTitle icon={TrendingUp}>Hồ sơ theo tuần</SectionTitle>
          <p className="hint">Số hồ sơ mới theo ngày nhận, gom theo tuần.</p>
          <TimeChart data={series} color={color} />
        </section>
      </div>

      {stage && (
        <section className="card" style={{ marginBottom: 14 }}>
          <SectionTitle icon={Users}>Ứng viên đã đạt mốc "{stage}" ({fmtInt(stageNames.length)})</SectionTitle>
          <p className="hint">Bấm vào tên để mở module HR Data với chi tiết hồ sơ.</p>
          {stageNames.length ? (
            <div className="names">
              {stageNames.map((c) => (
                <Link key={c.code} href={`/du-lieu?object=${SLUG[object]}&q=${encodeURIComponent(c.code)}`}>
                  {c.name} <span style={{ color: '#64748b', fontSize: 12 }}>({c.code})</span>
                </Link>
              ))}
            </div>
          ) : <div className="empty">Chưa có ứng viên</div>}
        </section>
      )}

      <div className="grid-2">
        <section className="card">
          <SectionTitle icon={Building2}>Theo bộ phận</SectionTitle>
          <Bars rows={depts} max={maxDept} />
        </section>
        <section className="card">
          <SectionTitle icon={Briefcase}>Theo vị trí ứng tuyển</SectionTitle>
          <Bars rows={positions} max={maxPos} />
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <SectionTitle icon={Share2}>Nguồn ứng viên</SectionTitle>
          <SourceDonut data={sources} />
        </section>
        <section className="card">
          <SectionTitle icon={CalendarDays}>Lịch phỏng vấn</SectionTitle>
          <p className="hint">Số ứng viên theo ngày phỏng vấn.</p>
          {cal.length ? (
            <div className="table-wrap" style={{ maxHeight: 240 }}>
              <table>
                <thead><tr><th>Ngày PV</th><th>Số ứng viên</th></tr></thead>
                <tbody>
                  {cal.map((r) => (
                    <tr key={r.date}>
                      <td>{fmtDate(parseIso(r.date))}</td>
                      <td>{r.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty">Chưa có lịch phỏng vấn</div>}
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <SectionTitle icon={Gauge}>Chỉ số chính</SectionTitle>
          <div className="grid-kpi" style={{ marginBottom: 0 }}>
            <Kpi label="Thời gian tuyển TB" value={fmtDays(m.avgTimeToHire)} sub={`Tính trên ${m.hiresWithDates} người đã nhận việc`} />
            <Kpi label="Tỷ lệ nhận việc" value={fmtPct(m.acceptanceRate)} sub="Nhận việc / (nhận việc + không nhận việc)" />
          </div>
        </section>
        <section className="card">
          <SectionTitle icon={AlarmClock}>Hồ sơ trễ hạn ({fmtInt(late.length)})</SectionTitle>
          {late.length ? (
            <div className="table-wrap" style={{ maxHeight: 240 }}>
              <table>
                <thead><tr><th>Mã UV</th><th>Họ và tên</th><th>Tiến độ</th><th>Cảnh báo</th></tr></thead>
                <tbody>
                  {late.slice(0, 50).map((x) => (
                    <tr key={x.candidate.code}>
                      <td>{x.candidate.code}</td>
                      <td>{x.candidate.name}</td>
                      <td>{x.candidate.status}</td>
                      <td><span className="pill warn">{x.alert}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty">Không có hồ sơ trễ</div>}
        </section>
      </div>
      <LateStats report={report} query={lateQ} path={path} params={sp} slug={slug} />

      <section className="card" style={{ marginTop: 14 }}>
        <SectionTitle icon={FileText}>Biên bản phỏng vấn</SectionTitle>
        <p className="hint">Chỗ dành sẵn cho tính năng ghi biên bản bằng giọng nói. Nội dung sẽ làm sau.</p>
        <div className="empty">Chưa mở</div>
      </section>
    </div>
  );
}

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="kpi">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}

function Bars({ rows, max }: { rows: { label: string; count: number; pct: number }[]; max: number }) {
  if (!rows.length) return <div className="empty">Chưa có dữ liệu</div>;
  return (
    <div>
      {rows.map((r) => (
        <div className="hbar" key={r.label}>
          <span title={r.label} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.label}</span>
          <div className="track"><span style={{ width: `${(r.count / max) * 100}%` }} /></div>
          <span className="n">{fmtInt(r.count)}</span>
        </div>
      ))}
    </div>
  );
}
