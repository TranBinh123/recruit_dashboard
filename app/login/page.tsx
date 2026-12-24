export default function Login() {
  return (
    <div className="card" style={{ maxWidth: 480, margin: '40px auto' }}>
      <h3>Đăng nhập</h3>
      <p>Đăng nhập bằng Google (chỉ email đã được Admin duyệt) chưa được cấu hình. Cần Google OAuth client ID/secret và danh sách người dùng trong Postgres.</p>
    </div>
  );
}
