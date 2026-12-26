'use client';

export default function ErrorState() {
  return (
    <div className="card empty" role="alert">
      <p>Không tải được dữ liệu. Kiểm tra kết nối rồi thử lại.</p>
      <button className="btn" type="button" onClick={() => window.location.reload()}>Thử lại</button>
    </div>
  );
}
