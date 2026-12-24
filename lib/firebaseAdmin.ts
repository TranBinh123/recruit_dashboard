// Xác minh ID token Firebase trên server. Chỉ cần projectId, không cần service account key.
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';

export async function verifyFirebaseIdToken(idToken: string): Promise<DecodedIdToken> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('Thiếu NEXT_PUBLIC_FIREBASE_PROJECT_ID');
  const app = getApps()[0] ?? initializeApp({ projectId });
  return getAuth(app).verifyIdToken(idToken);
}
