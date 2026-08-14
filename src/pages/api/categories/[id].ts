import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/db';
import { requireAuth } from '../../../lib/auth-helpers';

// DELETE /api/categories/[id] — delete a category
export const DELETE: APIRoute = async ({ params, cookies }) => {
  try {
    const userId = requireAuth(cookies);
    const id = params.id;
    if (!id) return new Response(JSON.stringify({ error: 'Missing category id.' }), { status: 400 });

    const db = getDb();
    const result = db.prepare('DELETE FROM categories WHERE id = ? AND user_id = ? AND is_default = 0').run(id, userId);
    if (result.changes === 0) {
      return new Response(JSON.stringify({ error: 'Category not found or cannot be deleted.' }), { status: 400 });
    }
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED') return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    console.error('Delete category error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
};
