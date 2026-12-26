export default function Loading() {
  return (
    <div role="status" aria-label="Đang tải dữ liệu">
      <div className="grid-kpi">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" />)}</div>
      <div className="skeleton tall" />
    </div>
  );
}
