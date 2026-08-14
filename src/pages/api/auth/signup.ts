import type { APIRoute } from 'astro';
import { getDb, hashPassword } from '../../../lib/db';
import { checkRateLimit, getClientIp } from '../../../lib/rate-limit';
import { randomBytes } from 'crypto';

function generateToken(): string {
  return randomBytes(32).toString('hex');
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/signup
export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const ip = getClientIp(request);
    const { allowed, remaining, resetIn } = checkRateLimit(`signup:${ip}`);
    if (!allowed) {
      return new Response(JSON.stringify({ error: `Too many signup attempts. Try again in ${Math.ceil(resetIn / 60000)} minutes.` }), {
        status: 429,
        headers: { 'Retry-After': String(Math.ceil(resetIn / 1000)) },
      });
    }
    const body = await request.json();
    const { name, email, password } = body;

    if (!name || !email || !password) {
      return new Response(JSON.stringify({ error: 'Name, email, and password are required.' }), { status: 400 });
    }
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      return new Response(JSON.stringify({ error: 'Invalid input.' }), { status: 400 });
    }
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 1 || trimmedName.length > 100) {
      return new Response(JSON.stringify({ error: 'Name must be 1-100 characters.' }), { status: 400 });
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      return new Response(JSON.stringify({ error: 'Invalid email format.' }), { status: 400 });
    }
    if (password.length < 8) {
      return new Response(JSON.stringify({ error: 'Password must be at least 8 characters.' }), { status: 400 });
    }
    if (password.length > 128) {
      return new Response(JSON.stringify({ error: 'Password must be under 128 characters.' }), { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(trimmedEmail);
    if (existing) {
      return new Response(JSON.stringify({ error: 'An account with this email already exists.' }), { status: 409 });
    }

    const userId = `user-${Date.now()}-${randomBytes(4).toString('hex')}`;
    const passwordHash = await hashPassword(password);
    db.prepare('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)').run(userId, trimmedName, trimmedEmail, passwordHash);

    const defaultCats = [
      { suffix: 'work', name: 'Work', color: '#0070f3', icon: 'briefcase' },
      { suffix: 'personal', name: 'Personal', color: '#7928ca', icon: 'user' },
      { suffix: 'projects', name: 'Projects', color: '#50e3c2', icon: 'folder' },
      { suffix: 'design', name: 'Design', color: '#ff0080', icon: 'palette' },
    ];
    const insertCat = db.prepare('INSERT OR IGNORE INTO categories (id, user_id, name, color, icon, is_default) VALUES (?, ?, ?, ?, ?, 1)');
    for (const cat of defaultCats) {
      insertCat.run(`${userId}-${cat.suffix}`, userId, cat.name, cat.color, cat.icon);
    }

    const token = generateToken();
    const maxAge = parseInt(process.env.SESSION_MAX_AGE_DAYS || '30') * 24 * 60 * 60;
    const expiresAt = new Date(Date.now() + maxAge * 1000).toISOString();
    db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expiresAt);

    const isSecure = new URL(request.url).protocol === 'https:';
    cookies.set('session', token, {
      path: '/',
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      maxAge,
    });

    return new Response(JSON.stringify({ success: true, user: { id: userId, name: trimmedName, email: trimmedEmail } }), { status: 201 });
  } catch (err) {
    console.error('Signup error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error.' }), { status: 500 });
  }
};
