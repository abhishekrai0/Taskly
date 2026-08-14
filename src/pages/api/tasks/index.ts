import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/db';
import { requireAuth } from '../../../lib/auth-helpers';
import { sanitizeString, sanitizePriority, sanitizeDate, sanitizeTime, sanitizeTags } from '../../../lib/sanitize';
import { randomBytes } from 'crypto';

// GET /api/tasks — list all tasks for current user
export const GET: APIRoute = async ({ cookies }) => {
  try {
    const userId = requireAuth(cookies);
    const db = getDb();
    const rows = db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC').all(userId) as any[];

    const tasks = rows.map(r => ({
      id: r.id,
      title: r.title,
      description: r.description,
      completed: !!r.completed,
      priority: r.priority,
      categoryId: r.category_id,
      dueDate: r.due_date,
      dueTime: r.due_time,
      tags: JSON.parse(r.tags || '[]'),
      subtasks: JSON.parse(r.subtasks || '[]'),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      completedAt: r.completed_at,
    }));

    return new Response(JSON.stringify({ tasks }), { status: 200 });
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }
    console.error('Get tasks error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
};

// POST /api/tasks — create a task
export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const userId = requireAuth(cookies);
    const body = await request.json();

    const title = sanitizeString(body.title, 200);
    if (!title) {
      return new Response(JSON.stringify({ error: 'Title is required' }), { status: 400 });
    }

    const description = sanitizeString(body.description, 2000);
    const priority = sanitizePriority(body.priority);
    const categoryId = sanitizeString(body.categoryId, 100) || 'inbox';
    const dueDate = sanitizeDate(body.dueDate);
    const dueTime = sanitizeTime(body.dueTime);
    const tags = sanitizeTags(body.tags);

    const id = `task-${Date.now()}-${randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    const db = getDb();
    db.prepare(`
      INSERT INTO tasks (id, user_id, title, description, completed, priority, category_id, due_date, due_time, tags, subtasks, created_at, updated_at)
      VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, '[]', ?, ?)
    `).run(id, userId, title, description, priority, categoryId, dueDate, dueTime, JSON.stringify(tags), now, now);

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as any;
    return new Response(JSON.stringify({
      task: {
        id: task.id, title: task.title, description: task.description, completed: !!task.completed,
        priority: task.priority, categoryId: task.category_id, dueDate: task.due_date, dueTime: task.due_time,
        tags: JSON.parse(task.tags || '[]'), subtasks: JSON.parse(task.subtasks || '[]'),
        createdAt: task.created_at, updatedAt: task.updated_at, completedAt: task.completed_at,
      }
    }), { status: 201 });
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }
    console.error('Create task error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
};
