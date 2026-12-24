import { Pool } from 'pg';

// POSTGRES_URL do Neon (Vercel Storage) cung cấp. Pool tái dùng kết nối giữa các lần gọi.
// Chỉ bật SSL khi không phải localhost (máy phát triển không có SSL).
const url = process.env.POSTGRES_URL ?? '';
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);

const globalForPg = globalThis as unknown as { pgPool?: Pool };

export const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString: url,
    ssl: isLocal ? false : { rejectUnauthorized: true },
    max: 5,
  });

if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool;
