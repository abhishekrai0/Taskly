import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/db';
import { randomBytes } from 'crypto';

// POST /api/tasks/bulk — batch upsert/delete tasks
export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const token = cookies.get('session')?.value;
    if (!token) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

    const db = getDb();
    const session = db.prepare('SELECT user_id FROM sessions WHERE token = ? AND expires_at > datetime(\'now\')').get(token) as any;
    if (!session) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

    const userId = session.user_id;
    const body = await request.json();
    const { upserts = [], deletes = [] } = body;

    const upsertStmt = db.prepare(`
      INSERT INTO tasks (id, user_id, title, description, completed, priority, category_id, due_date, due_time, tags, subtasks, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title, description = excluded.description, completed = excluded.completed,
        priority = excluded.priority, category_id = excluded.category_id, due_date = excluded.due_date,
        due_time = excluded.due_time, tags = excluded.tags, subtasks = excluded.subtasks, updated_at = excluded.updated_at
    `);

    const runUpserts = db.transaction(() => {
      for (const t of upserts) {
        const id = t.id || `task-${Date.now()}-${randomBytes(4).toString('hex')}`;
        const now = new Date().toISOString();
        upsertStmt.run(id, userId, t.title || '', t.description || '', t.completed ? 1 : 0,
          t.priority || 'none', t.categoryId || 'inbox', t.dueDate || null, t.dueTime || null,
          JSON.stringify(t.tags || []), JSON.stringify(t.subtasks || []),
          t.createdAt || now, t.updatedAt || now);
      }
    });
    runUpserts();

    if (deletes.length > 0) {
      const placeholders = deletes.map(() => '?').join(',');
      db.prepare(`DELETE FROM tasks WHERE id IN (${placeholders}) AND user_id = ?`).run(...deletes, userId);
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    console.error('Bulk tasks error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error.' }), { status: 500 });
  }
};
