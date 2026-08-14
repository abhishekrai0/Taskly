import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/db';
import { requireAuth } from '../../../lib/auth-helpers';
import { sanitizeString } from '../../../lib/sanitize';
import { randomBytes } from 'crypto';

// GET /api/categories — list all categories for current user
export const GET: APIRoute = async ({ cookies }) => {
  try {
    const userId = requireAuth(cookies);
    const db = getDb();
    const rows = db.prepare('SELECT * FROM categories WHERE user_id = ? ORDER BY created_at ASC').all(userId) as any[];

    const categories = rows.map(r => ({
      id: r.id, name: r.name, color: r.color, icon: r.icon, isDefault: !!r.is_default,
    }));

    return new Response(JSON.stringify({ categories }), { status: 200 });
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED') return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    console.error('Get categories error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
};

// POST /api/categories — create a category
export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const userId = requireAuth(cookies);
    const body = await request.json();

    const name = sanitizeString(body.name, 50);
    if (!name) return new Response(JSON.stringify({ error: 'Name is required' }), { status: 400 });

    const color = typeof body.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.color) ? body.color : '#8b5cf6';

    const id = `cat-${Date.now()}-${randomBytes(4).toString('hex')}`;
    const db = getDb();
    db.prepare('INSERT INTO categories (id, user_id, name, color) VALUES (?, ?, ?, ?)').run(id, userId, name, color);

    const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as any;
    return new Response(JSON.stringify({
      category: { id: cat.id, name: cat.name, color: cat.color, icon: cat.icon, isDefault: !!cat.is_default }
    }), { status: 201 });
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED') return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    console.error('Create category error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
};
