export type Priority = 'urgent' | 'high' | 'medium' | 'low' | 'none';

export type MainView = 'home' | 'inbox' | 'today' | 'upcoming' | 'completed' | 'category' | 'tag' | 'analytics';

export type SortOption = 'dueDate' | 'priority' | 'title' | 'createdAt';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  categoryId: string;
  dueDate?: string; // ISO date string YYYY-MM-DD
  dueTime?: string; // HH:mm format
  tags: string[];
  subtasks: SubTask[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  color: string; // Hex color or Tailwind color token
  icon?: string;
  isDefault?: boolean;
}

export interface FilterState {
  currentView: MainView;
  categoryId: string | null;
  selectedTag: string | null;
  priorityFilter: Priority | 'all';
  searchQuery: string;
  sortBy: SortOption;
  sortOrder: 'asc' | 'desc';
}

export interface AppStats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  dueTodayCount: number;
  overdueCount: number;
  completionRate: number;
  currentStreak: number;
}
