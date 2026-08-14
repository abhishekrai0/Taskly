import type { APIRoute } from 'astro';
import { getDb } from '../../lib/db';

// GET /api/sync — full data export for current user
export const GET: APIRoute = async ({ cookies }) => {
  try {
    const token = cookies.get('session')?.value;
    if (!token) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

    const db = getDb();
    const session = db.prepare('SELECT user_id FROM sessions WHERE token = ? AND expires_at > datetime(\'now\')').get(token) as any;
    if (!session) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

    const userId = session.user_id;
    const tasks = db.prepare('SELECT * FROM tasks WHERE user_id = ?').all(userId);
    const categories = db.prepare('SELECT * FROM categories WHERE user_id = ?').all(userId);

    return new Response(JSON.stringify({ tasks, categories }), { status: 200 });
  } catch (err) {
    console.error('Sync error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error.' }), { status: 500 });
  }
};
