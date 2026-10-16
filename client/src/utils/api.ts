import { apiFetch } from './apiFetch';
import { API_BASE } from './config';

export const api = {
  async post<T>(endpoint: string, data: unknown): Promise<T> {
    const response = await apiFetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || result.error || 'Request failed. Please try again.');
    return result;
  },

  async get<T>(endpoint: string): Promise<T> {
    const response = await apiFetch(`${API_BASE}${endpoint}`, {
      credentials: 'include',
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || result.error || 'Request failed. Please try again.');
    return result;
  },
};
