import type { Task, Category, FilterState, Priority, AppStats } from './types';
import { playCompleteSound, playUncheckSound, playDeleteSound } from './audio';
import { api } from './api-client';

function getTodayISO(): string {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

function getTomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function getPastDateISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1', title: 'Design clean design tokens for dashboard UI',
    description: 'Review typography scale, border radii, hairline colors, and light/dark theme variables.',
    completed: false, priority: 'urgent', categoryId: 'design', dueDate: getTodayISO(), dueTime: '14:00',
    tags: ['ui', 'design-system', 'v4'],
    subtasks: [
      { id: 'st-1', title: 'Audit color contrast ratios', completed: true },
      { id: 'st-2', title: 'Setup dark mode CSS custom properties', completed: true },
      { id: 'st-3', title: 'Verify mobile viewport responsivity', completed: false }
    ],
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: 'task-2', title: 'Prepare quarterly project roadmap presentation',
    description: 'Summarize key deliverables, upcoming feature milestones, and architecture improvements.',
    completed: false, priority: 'high', categoryId: 'work', dueDate: getTodayISO(), dueTime: '17:30',
    tags: ['work', 'planning'],
    subtasks: [
      { id: 'st-4', title: 'Draft slide deck outline', completed: true },
      { id: 'st-5', title: 'Gather engineering metrics', completed: false }
    ],
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: 'task-3', title: 'Review pull request: Tailwind v4 upgrade',
    description: 'Check breaking changes in `@import "tailwindcss"` and verify plugin configuration.',
    completed: false, priority: 'medium', categoryId: 'projects', dueDate: getTomorrowISO(),
    tags: ['code-review', 'astro'], subtasks: [],
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: 'task-4', title: 'Weekly grocery & household essentials',
    description: 'Fresh vegetables, oat milk, cold brew beans, and sourdough bread.',
    completed: false, priority: 'low', categoryId: 'personal', dueDate: getPastDateISO(1),
    tags: ['shopping', 'home'],
    subtasks: [
      { id: 'st-6', title: 'Cold brew coffee beans', completed: true },
      { id: 'st-7', title: 'Fresh fruits and greens', completed: false }
    ],
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: 'task-5', title: 'Configure Astro SSR site deployment build scripts',
    description: 'Ensure static site generation checks and output folder permissions are validated.',
    completed: true, priority: 'high', categoryId: 'projects', dueDate: getPastDateISO(2),
    tags: ['devops', 'astro'], subtasks: [],
    createdAt: getPastDateISO(3), updatedAt: getPastDateISO(2), completedAt: getPastDateISO(2)
  }
];

type StateChangeListener = () => void;

class TodoStore {
  private tasks: Task[] = [];
  private categories: Category[] = [];
  private listeners: Set<StateChangeListener> = new Set();
  private filterState: FilterState = {
    currentView: 'inbox',
    categoryId: null,
    selectedTag: null,
    priorityFilter: 'all',
    searchQuery: '',
    sortBy: 'dueDate',
    sortOrder: 'asc'
  };
  private loaded = false;

  constructor() {
    if (typeof window === 'undefined') return;
  }

  async init(): Promise<void> {
    if (typeof window === 'undefined') return;
    if (this.loaded) return;
    try {
      const [tasksRes, catsRes] = await Promise.all([api.getTasks(), api.getCategories()]);
      this.tasks = tasksRes.tasks;
      this.categories = catsRes.categories;
      this.loaded = true;
      this.notify();
    } catch (e) {
      console.error('Failed to load data from API:', e);
      // Fallback to localStorage if API is unavailable
      this.loadLocalFallback();
    }
  }

  private loadLocalFallback(): void {
    if (typeof window === 'undefined') return;
    try {
      const savedTasks = localStorage.getItem('taskly_todo_tasks_v2');
      const savedCats = localStorage.getItem('taskly_todo_categories_v2');
      if (savedTasks) this.tasks = JSON.parse(savedTasks);
      if (savedCats) this.categories = JSON.parse(savedCats);
    } catch { /* ignore */ }
    this.loaded = true;
  }

  private notify(): void {
    this.listeners.forEach(fn => fn());
  }

  subscribe(listener: StateChangeListener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  getFilterState(): FilterState {
    return { ...this.filterState };
  }

  setFilterState(patch: Partial<FilterState>): void {
    this.filterState = { ...this.filterState, ...patch };
    this.notify();
  }

  getTasks(): Task[] {
    return [...this.tasks];
  }

  getCategories(): Category[] {
    return [...this.categories];
  }

  getTask(id: string): Task | undefined {
    return this.tasks.find(t => t.id === id);
  }

  getCategory(id: string): Category | undefined {
    return this.categories.find(c => c.id === id);
  }

  getAllTags(): string[] {
    const tags = new Set<string>();
    this.tasks.forEach(t => t.tags.forEach(tag => tags.add(tag)));
    return Array.from(tags).sort();
  }

  getStats(): AppStats {
    const today = getTodayISO();
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const dueToday = this.tasks.filter(t => !t.completed && t.dueDate === today).length;
    const overdue = this.tasks.filter(t => !t.completed && t.dueDate && t.dueDate < today).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const completedDates = this.tasks
      .filter(t => t.completed && t.completedAt)
      .map(t => t.completedAt!.split('T')[0])
      .sort();

    let streak = 0;
    const d = new Date();
    while (true) {
      const iso = d.toISOString().split('T')[0];
      if (completedDates.includes(iso)) { streak++; d.setDate(d.getDate() - 1); } else break;
    }

    return { totalTasks: total, completedTasks: completed, pendingTasks: pending, dueTodayCount: dueToday, overdueCount: overdue, completionRate, currentStreak: streak };
  }

  getFilteredTasks(): Task[] {
    let filtered = [...this.tasks];
    const f = this.filterState;

    if (f.searchQuery) {
      const q = f.searchQuery.toLowerCase();
      filtered = filtered.filter(t => t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q) || t.tags.some(tag => tag.toLowerCase().includes(q)));
    }

    if (f.currentView === 'inbox') {
      filtered = filtered.filter(t => !t.completed);
    } else if (f.currentView === 'today') {
      const today = getTodayISO();
      filtered = filtered.filter(t => !t.completed && t.dueDate === today);
    } else if (f.currentView === 'upcoming') {
      filtered = filtered.filter(t => !t.completed && t.dueDate);
    } else if (f.currentView === 'completed') {
      filtered = filtered.filter(t => t.completed);
    } else if (f.currentView === 'category' && f.categoryId) {
      filtered = filtered.filter(t => !t.completed && t.categoryId === f.categoryId);
    } else if (f.currentView === 'tag' && f.selectedTag) {
      filtered = filtered.filter(t => !t.completed && t.tags.includes(f.selectedTag!));
    } else if (f.currentView === 'home') {
      filtered = filtered.filter(t => !t.completed);
    }

    if (f.priorityFilter !== 'all') {
      filtered = filtered.filter(t => t.priority === f.priorityFilter);
    }

    const priorityOrder: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 };
    filtered.sort((a, b) => {
      let cmp = 0;
      switch (f.sortBy) {
        case 'dueDate': cmp = (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'); break;
        case 'priority': cmp = priorityOrder[a.priority] - priorityOrder[b.priority]; break;
        case 'title': cmp = a.title.localeCompare(b.title); break;
        case 'createdAt': cmp = a.createdAt.localeCompare(b.createdAt); break;
      }
      return f.sortOrder === 'desc' ? -cmp : cmp;
    });

    return filtered;
  }

  async addTask(data: { title: string; description?: string; priority?: Priority; categoryId?: string; dueDate?: string; dueTime?: string; tags?: string[] }): Promise<Task> {
    try {
      const res = await api.createTask(data);
      this.tasks.unshift(res.task);
      this.notify();
      return res.task;
    } catch (e) {
      console.error('API addTask failed, falling back to local:', e);
      const task: Task = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: data.title, description: data.description, completed: false,
        priority: data.priority ?? 'none', categoryId: data.categoryId ?? 'inbox',
        dueDate: data.dueDate, dueTime: data.dueTime, tags: data.tags ?? [],
        subtasks: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      };
      this.tasks.unshift(task);
      this.saveLocalBackup();
      this.notify();
      return task;
    }
  }

  async updateTask(id: string, patch: Partial<Omit<Task, 'id' | 'createdAt'>>): Promise<void> {
    try {
      await api.updateTask(id, patch);
    } catch (e) {
      console.error('API updateTask failed:', e);
    }
    const idx = this.tasks.findIndex(t => t.id === id);
    if (idx === -1) return;
    this.tasks[idx] = { ...this.tasks[idx], ...patch, updatedAt: new Date().toISOString() };
    this.saveLocalBackup();
    this.notify();
  }

  async deleteTask(id: string): Promise<void> {
    const task = this.tasks.find(t => t.id === id);
    if (task && !task.completed) playDeleteSound();
    try {
      await api.deleteTask(id);
    } catch (e) {
      console.error('API deleteTask failed:', e);
    }
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.saveLocalBackup();
    this.notify();
  }

  async toggleTask(id: string): Promise<void> {
    const task = this.tasks.find(t => t.id === id);
    if (!task) return;
    const wasCompleted = task.completed;
    task.completed = !task.completed;
    task.updatedAt = new Date().toISOString();
    task.completedAt = task.completed ? new Date().toISOString() : undefined;
    if (task.completed) playCompleteSound(); else playUncheckSound();
    try {
      await api.updateTask(id, { completed: task.completed });
    } catch (e) {
      console.error('API toggleTask failed:', e);
    }
    this.saveLocalBackup();
    this.notify();
  }

  async addSubtask(taskId: string, title: string): Promise<void> {
    const task = this.tasks.find(t => t.id === taskId);
    if (!task) return;
    task.subtasks.push({ id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title, completed: false });
    task.updatedAt = new Date().toISOString();
    try {
      await api.updateTask(taskId, { subtasks: task.subtasks });
    } catch (e) { console.error(e); }
    this.saveLocalBackup();
    this.notify();
  }

  async toggleSubtask(taskId: string, subtaskId: string): Promise<void> {
    const task = this.tasks.find(t => t.id === taskId);
    if (!task) return;
    const st = task.subtasks.find(s => s.id === subtaskId);
    if (!st) return;
    st.completed = !st.completed;
    task.updatedAt = new Date().toISOString();
    try {
      await api.updateTask(taskId, { subtasks: task.subtasks });
    } catch (e) { console.error(e); }
    this.saveLocalBackup();
    this.notify();
  }

  async deleteSubtask(taskId: string, subtaskId: string): Promise<void> {
    const task = this.tasks.find(t => t.id === taskId);
    if (!task) return;
    task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
    task.updatedAt = new Date().toISOString();
    try {
      await api.updateTask(taskId, { subtasks: task.subtasks });
    } catch (e) { console.error(e); }
    this.saveLocalBackup();
    this.notify();
  }

  async addCategory(name: string, color: string): Promise<Category> {
    try {
      const res = await api.createCategory(name, color);
      this.categories.push(res.category);
      this.notify();
      return res.category;
    } catch (e) {
      console.error('API addCategory failed:', e);
      const cat: Category = { id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name, color, icon: '📁' };
      this.categories.push(cat);
      this.saveLocalBackup();
      this.notify();
      return cat;
    }
  }

  async bulkToggleComplete(ids: string[], completed: boolean): Promise<void> {
    for (const id of ids) {
      const task = this.tasks.find(t => t.id === id);
      if (task) {
        task.completed = completed;
        task.updatedAt = new Date().toISOString();
        task.completedAt = completed ? new Date().toISOString() : undefined;
        try { await api.updateTask(id, { completed }); } catch { /* */ }
      }
    }
    if (completed) playCompleteSound();
    this.saveLocalBackup();
    this.notify();
  }

  async bulkDelete(ids: string[]): Promise<void> {
    this.tasks = this.tasks.filter(t => !ids.includes(t.id));
    for (const id of ids) {
      try { await api.deleteTask(id); } catch { /* */ }
    }
    playDeleteSound();
    this.saveLocalBackup();
    this.notify();
  }

  exportData(): string {
    return JSON.stringify({ tasks: this.tasks, categories: this.categories, exportedAt: new Date().toISOString() }, null, 2);
  }

  importData(json: string): boolean {
    try {
      const data = JSON.parse(json);
      if (data.tasks && Array.isArray(data.tasks)) this.tasks = data.tasks;
      if (data.categories && Array.isArray(data.categories)) this.categories = data.categories;
      this.saveLocalBackup();
      this.notify();
      return true;
    } catch { return false; }
  }

  resetToSampleData(): void {
    this.tasks = [...INITIAL_TASKS];
    this.categories = [
      { id: 'work', name: 'Work', color: '#0070f3', icon: 'briefcase', isDefault: true },
      { id: 'personal', name: 'Personal', color: '#7928ca', icon: 'user', isDefault: true },
      { id: 'projects', name: 'Projects', color: '#50e3c2', icon: 'folder', isDefault: true },
      { id: 'design', name: 'Design', color: '#ff0080', icon: 'palette', isDefault: true },
    ];
    this.saveLocalBackup();
    this.notify();
  }

  private saveLocalBackup(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('taskly_todo_tasks_v2', JSON.stringify(this.tasks));
      localStorage.setItem('taskly_todo_categories_v2', JSON.stringify(this.categories));
    } catch { /* ignore */ }
  }
}

export const store = new TodoStore();
