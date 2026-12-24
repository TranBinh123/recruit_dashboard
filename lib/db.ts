import { Pool } from 'pg';

// POSTGRES_URL do Neon (Vercel Storage) cung cấp. Pool tái dùng kết nối giữa các lần gọi.
const globalForPg = globalThis as unknown as { pgPool?: Pool };

export const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString: process.env.POSTGRES_URL,
    ssl: { rejectUnauthorized: true },
    max: 5,
  });

if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool;
