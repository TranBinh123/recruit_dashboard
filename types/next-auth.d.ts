import type { DefaultSession } from 'next-auth';
import type { Role } from '../lib/rbac';

declare module 'next-auth' {
  interface Session {
    user: DefaultSession['user'] & { role?: Role; departments: string[] };
  }
}
declare module 'next-auth/jwt' {
  interface JWT {
    role?: Role;
    departments?: string[];
  }
}
