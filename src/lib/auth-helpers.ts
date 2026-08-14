import type { APIContext } from 'astro';
import { getDb } from './db';

export function getUserIdFromCookies(cookies: APIContext['cookies']): string | null {
  const token = cookies.get('session')?.value;
  if (!token) return null;

  try {
    const db = getDb();
    const session = db.prepare(`
      SELECT user_id FROM sessions
      WHERE token = ? AND expires_at > datetime('now')
    `).get(token) as any;
    return session?.user_id ?? null;
  } catch {
    return null;
  }
}

export function requireAuth(cookies: APIContext['cookies']): string {
  const userId = getUserIdFromCookies(cookies);
  if (!userId) {
    throw new Error('UNAUTHORIZED');
  }
  return userId;
}
