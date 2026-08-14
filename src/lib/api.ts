export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface ApiResponse<T> {
  status: number;
  ok: boolean;
  data: T | null;
  error: string | null;
}

export async function apiFetch<T = unknown>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* no JSON body */
  }

  if (!res.ok) {
    const message = data && typeof data === 'object' && 'error' in data
      ? (data as { error: string }).error
      : `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}