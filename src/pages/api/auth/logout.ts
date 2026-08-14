import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/db';

// POST /api/auth/logout
export const POST: APIRoute = async ({ cookies }) => {
  try {
    const token = cookies.get('session')?.value;
    if (token) {
      const db = getDb();
      db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    }
    cookies.delete('session', { path: '/' });
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    console.error('Logout error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error.' }), { status: 500 });
  }
};
