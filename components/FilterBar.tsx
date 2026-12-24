import Link from 'next/link';

export interface FilterOptions {
  departments: string[];
  positions: string[];
  sources: string[];
}

// Bộ lọc dùng GET nên link chia sẻ được. Giá trị lấy từ dữ liệu trong phạm vi quyền của người xem.
export function FilterBar({ basePath, values, options, hidden }: {
  basePath: string;
  values: Record<string, string | undefined>;
  options: FilterOptions;
  hidden: Record<string, string | undefined>;
}) {
  return (
    <form className="filters" method="get" action={basePath}>
      {Object.entries(hidden).map(([k, v]) => v ? <input key={k} type="hidden" name={k} value={v} /> : null)}
      <label>Từ ngày nhận HS<input type="date" name="from" defaultValue={values.from ?? ''} /></label>
      <label>Đến ngày<input type="date" name="to" defaultValue={values.to ?? ''} /></label>
      <label>Bộ phận
        <select name="department" defaultValue={values.department ?? ''}>
          <option value="">Tất cả</option>
          {options.departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </label>
      <label>Vị trí
        <select name="position" defaultValue={values.position ?? ''}>
          <option value="">Tất cả</option>
          {options.positions.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </label>
      <label>Nguồn
        <select name="source" defaultValue={values.source ?? ''}>
          <option value="">Tất cả</option>
          {options.sources.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <button className="btn" type="submit">Lọc</button>
      <Link className="btn ghost" href={basePath}>Xóa lọc</Link>
    </form>
  );
}
