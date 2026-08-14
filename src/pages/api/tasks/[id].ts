import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/db';
import { requireAuth } from '../../../lib/auth-helpers';
import { sanitizeString, sanitizePriority, sanitizeDate, sanitizeTime, sanitizeTags } from '../../../lib/sanitize';

// PUT /api/tasks/[id] — update a task
export const PUT: APIRoute = async ({ params, request, cookies }) => {
  try {
    const userId = requireAuth(cookies);
    const taskId = params.id;
    if (!taskId) return new Response(JSON.stringify({ error: 'Task ID required' }), { status: 400 });

    const body = await request.json();
    const db = getDb();

    const existing = db.prepare('SELECT id FROM tasks WHERE id = ? AND user_id = ?').get(taskId, userId);
    if (!existing) return new Response(JSON.stringify({ error: 'Task not found' }), { status: 404 });

    const sets: string[] = [];
    const vals: any[] = [];

    if (body.title !== undefined) {
      const title = sanitizeString(body.title, 200);
      if (!title) return new Response(JSON.stringify({ error: 'Title cannot be empty' }), { status: 400 });
      sets.push('title = ?'); vals.push(title);
    }
    if (body.description !== undefined) { sets.push('description = ?'); vals.push(sanitizeString(body.description, 2000)); }
    if (body.completed !== undefined) {
      sets.push('completed = ?'); vals.push(body.completed ? 1 : 0);
      if (body.completed) { sets.push('completed_at = ?'); vals.push(new Date().toISOString()); }
      else { sets.push('completed_at = NULL'); }
    }
    if (body.priority !== undefined) { sets.push('priority = ?'); vals.push(sanitizePriority(body.priority)); }
    if (body.categoryId !== undefined) { sets.push('category_id = ?'); vals.push(sanitizeString(body.categoryId, 100) || 'inbox'); }
    if (body.dueDate !== undefined) { sets.push('due_date = ?'); vals.push(sanitizeDate(body.dueDate)); }
    if (body.dueTime !== undefined) { sets.push('due_time = ?'); vals.push(sanitizeTime(body.dueTime)); }
    if (body.tags !== undefined) { sets.push('tags = ?'); vals.push(JSON.stringify(sanitizeTags(body.tags))); }
    if (body.subtasks !== undefined) {
      const subtasks = Array.isArray(body.subtasks) ? body.subtasks.slice(0, 50) : [];
      sets.push('subtasks = ?'); vals.push(JSON.stringify(subtasks));
    }

    sets.push('updated_at = ?');
    vals.push(new Date().toISOString());
    vals.push(taskId);

    if (sets.length > 1) {
      db.prepare(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    }

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as any;
    return new Response(JSON.stringify({
      task: {
        id: task.id, title: task.title, description: task.description, completed: !!task.completed,
        priority: task.priority, categoryId: task.category_id, dueDate: task.due_date, dueTime: task.due_time,
        tags: JSON.parse(task.tags || '[]'), subtasks: JSON.parse(task.subtasks || '[]'),
        createdAt: task.created_at, updatedAt: task.updated_at, completedAt: task.completed_at,
      }
    }), { status: 200 });
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED') return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    console.error('Update task error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
};

// DELETE /api/tasks/[id] — delete a task
export const DELETE: APIRoute = async ({ params, cookies }) => {
  try {
    const userId = requireAuth(cookies);
    const taskId = params.id;
    if (!taskId) return new Response(JSON.stringify({ error: 'Task ID required' }), { status: 400 });

    const db = getDb();
    const result = db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(taskId, userId);
    if (result.changes === 0) return new Response(JSON.stringify({ error: 'Task not found' }), { status: 404 });

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED') return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    console.error('Delete task error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
};
