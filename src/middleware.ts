import { defineMiddleware } from 'astro:middleware';

const securityHeaders: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
].join('; ');

export const onRequest = defineMiddleware(async (context, next) => {
  const url = new URL(context.request.url);

  // HTTPS enforcement in production
  // Check X-Forwarded-Proto to avoid redirect loops on platforms like Render
  // that terminate SSL at the proxy level and forward requests internally as http://
  const proto = context.request.headers.get('x-forwarded-proto');
  const isHttps = url.protocol === 'https:' || proto === 'https';
  if (process.env.NODE_ENV === 'production' && !isHttps) {
    const httpsUrl = `https://${url.host}${url.pathname}${url.search}`;
    return new Response(null, {
      status: 301,
      headers: { Location: httpsUrl },
    });
  }

  const response = await next();

  // Add security headers
  response.headers.set('Content-Security-Policy', csp);
  for (const [key, value] of Object.entries(securityHeaders)) {
    response.headers.set(key, value);
  }

  // Remove server identification
  response.headers.delete('X-Powered-By');
  response.headers.delete('Server');

  return response;
});
