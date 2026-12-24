-- Chạy một lần trong Neon SQL Editor (Vercel → Storage → database → SQL Editor).

CREATE TABLE IF NOT EXISTS app_users (
  email        text PRIMARY KEY,               -- lưu chữ thường
  role         text NOT NULL CHECK (role IN ('admin', 'hr', 'dept')),
  departments  text[] NOT NULL DEFAULT '{}',   -- dùng khi role = 'dept'
  active       boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now()
);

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
