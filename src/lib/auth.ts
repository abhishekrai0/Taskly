export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...options.headers as any },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export async function signUp(name: string, email: string, password: string): Promise<{ success: boolean; error?: string }> {
  try {
    await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    window.dispatchEvent(new CustomEvent('auth-change'));
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Sign up failed.' };
  }
}

export async function login(email: string, password: string): Promise<{ success: boolean; error?: string }> {
  try {
    await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    window.dispatchEvent(new CustomEvent('auth-change'));
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message || 'Login failed.' };
  }
}

export async function logout(): Promise<void> {
  try {
    await request('/api/auth/logout', { method: 'POST' });
  } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('auth-change'));
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const data = await request<{ user: AuthUser | null }>('/api/auth/me');
    return data.user;
  } catch {
    return null;
  }
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}
