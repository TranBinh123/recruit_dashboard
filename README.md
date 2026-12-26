# TalentFlow · Dashboard tình hình tuyển dụng

Trạng thái: đăng nhập Google và phân quyền theo bảng `app_users` đã có. Dữ liệu vẫn là mẫu giả lập, chưa kết nối Google Sheet.

## Chạy thử

```bash
npm install
cp .env.example .env.local
npm run dev                  # http://localhost:3000
npm test                     # unit test logic
npm run build
```

Đăng nhập: chỉ email có trong bảng `app_users` (đang `active`) mới vào được. Thêm người dùng bằng SQL trong Neon, ví dụ:

```sql
INSERT INTO app_users (email, role, departments)
VALUES ('ten@congty.com', 'dept', ARRAY['Phòng Bếp']);
```

Lần đầu triển khai: chạy `db/schema.sql` trong Neon SQL Editor. Tài khoản giả lập `DEV_USER_*` chỉ hoạt động khi `NODE_ENV` khác `production`.

## Cấu trúc

```
app/
  o/[object]/        dashboard theo đối tượng (co-huu, dich-vu, dich-vu-tet)
  du-lieu/           module HR Data: 14 cột, tìm kiếm, phân trang
  admin/             đồng bộ (chưa nối), ngưỡng cảnh báo (chỉ xem), nhật ký truy cập
lib/
  domain.ts          đối tượng, phễu theo đối tượng, trạng thái, ngưỡng cảnh báo mặc định
  candidate.ts       mốc đã đạt, cảnh báo trễ (theo logic cột "Cảnh báo" trong Sheet)
  stats.ts           KPI, phễu, chuỗi theo tuần, nguồn, bộ phận, vị trí, lịch PV, chỉ số
  rbac.ts            phạm vi dữ liệu theo vai trò và bộ phận (dùng cả ở server)
  sheetMapping.ts    ánh xạ cột tab Data -> trường nội bộ (không đọc cột nhạy cảm)
  rows.ts            14 cột của HR Data
  sample.ts          dữ liệu mẫu giả lập
  store.ts           nguồn dữ liệu (hiện là mẫu)
  audit.ts           nhật ký truy cập, giữ 31 ngày (bộ nhớ, chưa lưu Postgres)
```

## Quy tắc đã áp dụng

- Sai mật khẩu 5 lần: khóa đăng nhập bằng mật khẩu trong 15 phút. Đăng nhập Google và phiên đang mở không bị ảnh hưởng. Bỏ chọn "Đang hoạt động" vẫn chặn mọi cách đăng nhập.
- Phễu theo đối tượng: Cơ hữu có "Gửi offer"; Dịch vụ không có "Gửi offer"; Dịch vụ Tết bỏ "Đạt sàng lọc".
- Trạng thái → mốc: xem `STATUS_STAGE` trong `lib/domain.ts`. Trạng thái không có trong bảng thì suy ra từ ngày.
- "Hôm nay" khi tính trễ lấy theo giờ Việt Nam.
- Thống kê trễ hạn (ở mỗi dashboard: biểu đồ tròn theo giai đoạn cạnh "Chỉ số chính", danh sách ngay bên dưới; Admin/HR rê chuột xem thêm số theo bộ phận): chỉ tính hồ sơ đang trễ (đúng cột Cảnh báo), chia theo giai đoạn phỏng vấn, trả biên bản, trình.
- API: `GET /api/tre-han?object=co-huu|dich-vu|dich-vu-tet` kèm tùy chọn `from`, `to`, `department`, `position`, `source`, `ltype=interview|minutes|submit`, `lpage`.
- Cảnh báo trễ: phỏng vấn 7 ngày từ ngày nhận HS; trả biên bản 1 ngày từ ngày PV; trình 1 ngày làm việc từ ngày nhận BB. Ngày lễ chưa tính.
- Tỷ lệ nhận việc = nhận việc / (nhận việc + đạt nhưng không nhận việc).
- Thời gian tuyển TB = ngày nhận việc − ngày nhận HS, chỉ tính người đã nhận việc có đủ hai ngày.
- Mọi dữ liệu được lọc theo bộ phận ở server trước khi tính. Trình duyệt không quyết định phạm vi.
- Không có chức năng xuất Excel/CSV.

## Chưa làm (cần thông tin hoặc quyền)

1. Quản lý người dùng trên giao diện Admin (hiện thêm bằng SQL).
2. Đồng bộ thủ công từ Google Sheet (cần service account đã được chia sẻ quyền đọc).
3. Lưu audit log và snapshot vào Postgres.
4. Admin sửa ngưỡng cảnh báo và gán bộ phận trên giao diện (hiện chỉ đọc / cấu hình qua biến môi trường).
5. Màu chủ đạo theo đối tượng (đang dùng màu tạm: xanh lá, xanh dương, đỏ).
6. Nội dung biên bản phỏng vấn bằng giọng nói (đã có ô trống).
7. Tab "Người phụ trách" chưa có trong dữ liệu.
8. Danh sách ngày lễ cho tính ngày làm việc.

## Lưu ý bảo mật

- Credential Google không được đưa ra trình duyệt. Dùng biến môi trường trên Vercel/Render.
- Dữ liệu mẫu trong `lib/sample.ts` là giả lập, không lấy từ hồ sơ thật.
