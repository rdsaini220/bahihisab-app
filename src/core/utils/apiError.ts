import type { AxiosError } from 'axios';

interface ApiErrorPayload {
  message?: string;
  detail?: string;
  error?: unknown;
}

/**
 * Extracts the exact human-readable message returned by the backend API.
 * Prefers `response.data.message`, then `response.data.detail`, then validation array entries.
 */
export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  const axiosError = error as AxiosError<ApiErrorPayload>;
  const data = axiosError?.response?.data;

  if (typeof data?.message === 'string' && data.message.trim().length > 0) {
    return data.message.trim();
  }

  if (typeof data?.detail === 'string' && data.detail.trim().length > 0) {
    return data.detail.trim();
  }

  if (Array.isArray(data?.error) && data.error.length > 0) {
    const first = data.error[0] as { field?: string; message?: string };
    if (first?.message) {
      return first.field ? `${first.field}: ${first.message}` : first.message;
    }
  }

  if (typeof axiosError?.message === 'string' && axiosError.message.trim().length > 0) {
    return axiosError.message.trim();
  }

  return fallback;
}
