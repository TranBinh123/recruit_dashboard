// Cấu hình an toàn cho Edge (middleware): không import database.
import type { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import MicrosoftEntraID from 'next-auth/providers/microsoft-entra-id';

// Chỉ nhận tài khoản thuộc tenant Microsoft 365 của công ty. Thiếu biến thì mặc định 'common' và sẽ bị chặn ở signIn.
const tenantId = process.env.MICROSOFT_TENANT_ID ?? 'common';

export const authConfig = {
  providers: [
    MicrosoftEntraID({
      clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
      clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
      issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
      // Claim email có thể trống; UPN (preferred_username) thường là email công ty.
      profile(p) {
        return {
          id: String(p.sub),
          name: p.name ?? null,
          email: String(p.email ?? p.preferred_username ?? '').toLowerCase(),
          image: null,
        };
      },
    }),
    Google({
      clientId: process.env.GOOGLE_OAUTH_CLIENT_ID,
      clientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
    }),
  ],
  session: { strategy: 'jwt', maxAge: 8 * 60 * 60 },
  pages: { signIn: '/login' },
  trustHost: true,
  callbacks: {
    authorized({ auth }) {
      return !!auth?.user;
    },
  },
} satisfies NextAuthConfig;
