const ENTITY_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
};

const ENTITY_RE = /[&<>"']/g;

export function escapeHtml(str: string): string {
  return str.replace(ENTITY_RE, (ch) => ENTITY_MAP[ch] || ch);
}

export function sanitizeString(input: unknown, maxLen = 500): string {
  if (typeof input !== 'string') return '';
  return escapeHtml(input.trim().slice(0, maxLen));
}

export function sanitizeTags(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((t): t is string => typeof t === 'string')
    .map((t) => t.trim().toLowerCase().slice(0, 50))
    .filter(Boolean)
    .slice(0, 20);
}

const PRIORITIES = new Set(['urgent', 'high', 'medium', 'low', 'none']);

export function sanitizePriority(input: unknown): string {
  if (typeof input !== 'string') return 'none';
  return PRIORITIES.has(input) ? input : 'none';
}

export function sanitizeDate(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(input) ? input : null;
}

export function sanitizeTime(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  return /^\d{2}:\d{2}$/.test(input) ? input : null;
}
