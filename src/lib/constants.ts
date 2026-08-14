import type { Category } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'work', name: 'Work', color: '#0070f3', icon: 'briefcase', isDefault: true },
  { id: 'personal', name: 'Personal', color: '#7928ca', icon: 'user', isDefault: true },
  { id: 'projects', name: 'Projects', color: '#50e3c2', icon: 'folder', isDefault: true },
  { id: 'design', name: 'Design', color: '#ff0080', icon: 'palette', isDefault: true },
];
