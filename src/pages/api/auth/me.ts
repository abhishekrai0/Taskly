import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/db';

// GET /api/auth/me
export const GET: APIRoute = async ({ cookies }) => {
  try {
    const token = cookies.get('session')?.value;
    if (!token) {
      return new Response(JSON.stringify({ user: null }), { status: 200 });
    }

    const db = getDb();
    const session = db.prepare(`
      SELECT s.user_id, u.name, u.email
      FROM sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.token = ? AND s.expires_at > datetime('now')
    `).get(token) as any;

    if (!session) {
      cookies.delete('session', { path: '/' });
      return new Response(JSON.stringify({ user: null }), { status: 200 });
    }

    return new Response(JSON.stringify({ user: { id: session.user_id, name: session.name, email: session.email } }), { status: 200 });
  } catch (err) {
    console.error('Auth check error:', err);
    return new Response(JSON.stringify({ user: null }), { status: 200 });
  }
};
