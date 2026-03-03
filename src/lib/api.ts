import { User, Job, Application, Payment, Rating, Report, UserRole } from '@/types';

const BASE = import.meta.env.VITE_API_URL || '';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const res = await fetch(BASE + path, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...options
  });

  const json: ApiResponse<T> = await res.json();
  if (!json.success) {
    throw new Error(json.error || 'API error');
  }
  return json.data as T;
}

// authentication
export const authApi = {
  register: (name: string, email: string, password: string, role: UserRole) =>
    request<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role })
    }),

  login: (email: string, password: string) =>
    request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  me: () => request<User>('/api/auth/me')
};

// jobs
export const jobApi = {
  create: (job: Omit<Job, 'id' | 'createdAt' | 'providerName' | 'providerRating' | 'workerId' | 'workerName'>) => request<Job>('/api/jobs', { method: 'POST', body: JSON.stringify(job) }),
  list: (params?: Record<string, string>) =>
    request<Job[]>(
      '/api/jobs' + (params ? '?' + new URLSearchParams(params).toString() : '')
    ),
  get: (id: string) => request<Job>(`/api/jobs/${id}`),
  update: (id: string, updates: Partial<Job>) =>
    request<Job>(`/api/jobs/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
  delete: (id: string) => request<void>(`/api/jobs/${id}`, { method: 'DELETE' }),
  search: (q: string) => request<Job[]>(`/api/jobs/search?query=${encodeURIComponent(q)}`),
  provider: (providerId: string) => request<Job[]>(`/api/jobs/provider/${providerId}`),
  worker: (workerId: string) => request<Job[]>(`/api/jobs/worker/${workerId}`)
};

// applications
export const applicationApi = {
  create: (app: Omit<Application, 'id' | 'appliedAt' | 'jobTitle' | 'workerName' | 'workerRating'>) =>
    request<Application>('/api/applications', { method: 'POST', body: JSON.stringify(app) }),
  get: (id: string) => request<Application>(`/api/applications/${id}`),
  byJob: (jobId: string) => request<Application[]>(`/api/applications/job/${jobId}`),
  byWorker: (workerId: string) => request<Application[]>(`/api/applications/worker/${workerId}`),
  updateStatus: (id: string, status: Application['status']) =>
    request<Application>(`/api/applications/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),
  delete: (id: string) => request<void>(`/api/applications/${id}`, { method: 'DELETE' })
};

// payments
export const paymentApi = {
  create: (p: Omit<Payment, 'id' | 'paidAt' | 'jobTitle'>) =>
    request<Payment>('/api/payments', { method: 'POST', body: JSON.stringify(p) }),
  get: (id: string) => request<Payment>(`/api/payments/${id}`),
  byWorker: (workerId: string) =>
    request<Payment[]>(`/api/payments/worker/${workerId}`),
  byProvider: (providerId: string) =>
    request<Payment[]>(`/api/payments/provider/${providerId}`),
  updateStatus: (id: string, status: Payment['status']) =>
    request<Payment>(`/api/payments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),
  delete: (id: string) => request<void>(`/api/payments/${id}`, { method: 'DELETE' })
};

// ratings
export const ratingApi = {
  create: (r: Omit<Rating, 'id' | 'createdAt'>) =>
    request<Rating>('/api/ratings', { method: 'POST', body: JSON.stringify(r) }),
  byUser: (userId: string) => request<Rating[]>(`/api/ratings/user/${userId}`),
  byJob: (jobId: string) => request<Rating[]>(`/api/ratings/job/${jobId}`),
  delete: (id: string) => request<void>(`/api/ratings/${id}`, { method: 'DELETE' })
};

// reports
export const reportApi = {
  create: (r: Omit<Report, 'id' | 'createdAt'>) =>
    request<Report>('/api/reports', { method: 'POST', body: JSON.stringify(r) }),
  get: (id: string) => request<Report>(`/api/reports/${id}`),
  list: (params?: Record<string, string>) =>
    request<Report[]>(
      '/api/reports' + (params ? '?' + new URLSearchParams(params).toString() : '')
    ),
  updateStatus: (id: string, status: Report['status']) =>
    request<Report>(`/api/reports/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),
  delete: (id: string) => request<void>(`/api/reports/${id}`, { method: 'DELETE' })
};

// users
export const userApi = {
  search: (query: string) => request<User[]>(`/api/users/search?query=${encodeURIComponent(query)}`),
  byRole: (role: UserRole) => request<User[]>(`/api/users/role/${role}`),
  get: (id: string) => request<User>(`/api/users/${id}`),
  getRatings: (id: string) => request<Rating[]>(`/api/users/${id}/ratings`),
  update: (id: string, updates: Partial<User>) =>
    request<User>(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(updates) })
};
