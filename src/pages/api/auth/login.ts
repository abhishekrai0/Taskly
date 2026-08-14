import type { APIRoute } from 'astro';
import { getDb, verifyPassword } from '../../../lib/db';
import { checkRateLimit, getClientIp } from '../../../lib/rate-limit';
import { randomBytes } from 'crypto';

function generateToken(): string {
  return randomBytes(32).toString('hex');
}

// POST /api/auth/login
export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const ip = getClientIp(request);
    const { allowed, remaining, resetIn } = checkRateLimit(`login:${ip}`);
    if (!allowed) {
      return new Response(JSON.stringify({ error: `Too many login attempts. Try again in ${Math.ceil(resetIn / 60000)} minutes.` }), {
        status: 429,
        headers: { 'Retry-After': String(Math.ceil(resetIn / 1000)) },
      });
    }
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return new Response(JSON.stringify({ error: 'Email and password are required.' }), { status: 400 });
    }

    if (typeof email !== 'string' || typeof password !== 'string') {
      return new Response(JSON.stringify({ error: 'Invalid input.' }), { status: 400 });
    }

    const db = getDb();
    const user = db.prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?').get(email) as any;

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return new Response(JSON.stringify({ error: 'Invalid email or password.' }), { status: 401 });
    }

    db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();

    const token = generateToken();
    const maxAge = parseInt(process.env.SESSION_MAX_AGE_DAYS || '30') * 24 * 60 * 60;
    const expiresAt = new Date(Date.now() + maxAge * 1000).toISOString();
    db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, user.id, expiresAt);

    const isSecure = new URL(request.url).protocol === 'https:';
    cookies.set('session', token, {
      path: '/',
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      maxAge,
    });

    return new Response(JSON.stringify({ success: true, user: { id: user.id, name: user.name, email: user.email } }), { status: 200 });
  } catch (err) {
    console.error('Login error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error.' }), { status: 500 });
  }
};
