-- Chạy một lần trong Neon SQL Editor (Vercel → Storage → database → SQL Editor).

CREATE TABLE IF NOT EXISTS app_users (
  email        text PRIMARY KEY,               -- lưu chữ thường
  role         text NOT NULL CHECK (role IN ('admin', 'hr', 'dept')),
  departments  text[] NOT NULL DEFAULT '{}',   -- dùng khi role = 'dept'
  active       boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  password_hash text,                          -- bcrypt, do Admin đặt
  failed_attempts int NOT NULL DEFAULT 0,      -- số lần đăng nhập sai liên tiếp
  locked_at    timestamptz                     -- có giá trị khi bị khóa tạm (sai quá 5 lần)
);

-- Nếu bảng đã tồn tại, chạy từng lệnh riêng (Neon SQL Editor):
-- ALTER TABLE app_users ADD COLUMN IF NOT EXISTS password_hash text;
-- ALTER TABLE app_users ADD COLUMN IF NOT EXISTS failed_attempts int NOT NULL DEFAULT 0;
-- ALTER TABLE app_users ADD COLUMN IF NOT EXISTS locked_at timestamptz;
-- ALTER TABLE app_users DROP COLUMN IF EXISTS requested_at;

CREATE TABLE IF NOT EXISTS audit_log (
  id       bigserial PRIMARY KEY,
  at       timestamptz NOT NULL DEFAULT now(),
  email    text NOT NULL,
  action   text NOT NULL,
  detail   text NOT NULL DEFAULT ''
);

-- Admin đầu tiên
INSERT INTO app_users (email, role)
VALUES ('dptbinh193@gmail.com', 'admin')
ON CONFLICT (email) DO UPDATE SET role = 'admin', active = true;

-- ===== Đồng bộ Google Sheet (chạy thêm phần này) =====

-- Mỗi ứng viên một dòng. data là JSON đã làm sạch, không chứa SĐT/email/CCCD.
CREATE TABLE IF NOT EXISTS candidates (
  code  text PRIMARY KEY,
  data  jsonb NOT NULL
);

-- Một dòng duy nhất: lần đồng bộ gần nhất.
CREATE TABLE IF NOT EXISTS sync_state (
  id          int PRIMARY KEY DEFAULT 1,
  synced_at   timestamptz NOT NULL,
  synced_by   text NOT NULL,
  row_count   int NOT NULL,
  issues      jsonb NOT NULL DEFAULT '[]'
);

-- ===== Ngưỡng cảnh báo trễ (Admin chỉnh được) =====
CREATE TABLE IF NOT EXISTS alert_settings (
  id               int PRIMARY KEY DEFAULT 1,
  interview_days   int NOT NULL DEFAULT 7,
  minutes_days     int NOT NULL DEFAULT 1,
  submit_workdays  int NOT NULL DEFAULT 1,
  updated_by       text NOT NULL DEFAULT '',
  updated_at       timestamptz NOT NULL DEFAULT now()
);
