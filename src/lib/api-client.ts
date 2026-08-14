const API_BASE = '';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers as any },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

// Auth
export const api = {
  async signup(name: string, email: string, password: string) {
    return request<{ success: boolean; user: { id: string; name: string; email: string } }>(
      '/api/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) }
    );
  },

  async login(email: string, password: string) {
    return request<{ success: boolean; user: { id: string; name: string; email: string } }>(
      '/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }
    );
  },

  async logout() {
    return request<{ success: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  async getMe() {
    return request<{ user: { id: string; name: string; email: string } | null }>('/api/auth/me');
  },

  // Tasks
  async getTasks() {
    return request<{ tasks: any[] }>('/api/tasks');
  },

  async createTask(data: { title: string; description?: string; priority?: string; categoryId?: string; dueDate?: string; dueTime?: string; tags?: string[] }) {
    return request<{ task: any }>('/api/tasks', { method: 'POST', body: JSON.stringify(data) });
  },

  async updateTask(id: string, patch: Record<string, any>) {
    return request<{ task: any }>(`/api/tasks/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
  },

  async deleteTask(id: string) {
    return request<{ success: boolean }>(`/api/tasks/${id}`, { method: 'DELETE' });
  },

  // Categories
  async getCategories() {
    return request<{ categories: any[] }>('/api/categories');
  },

  async createCategory(name: string, color: string) {
    return request<{ category: any }>('/api/categories', { method: 'POST', body: JSON.stringify({ name, color }) });
  },
};
