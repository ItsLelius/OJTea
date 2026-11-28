import { useEffect, useRef, useState } from 'react';
import type { Result } from '../types';
import { useToast } from '../components/toast';

export type ActionStatus = 'idle' | 'loading' | 'success' | 'error';
export type ActionToast = { type: 'success' | 'error'; message: string };
export interface ActionOptions<T, Args extends unknown[]> {
  successMessage?: string | ((data: T | undefined, args: Args) => string);
  errorMessage?: string | ((error: string) => string);
  onToast?: (toast: ActionToast) => void;
}

export function useAction<Args extends unknown[], T = void>(fn: (...args: Args) => Promise<Result<T>>, options: ActionOptions<T, Args> = {}) {
  const toast = useToast();
  const notify = options.onToast ?? toast;
  const [status, setStatus] = useState<ActionStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  async function run(...args: Args): Promise<Result<T>> {
    if (busy.current) return { ok: false, error: 'An action is already in progress.' };
    busy.current = true;
    setStatus('loading');
    setError(null);
    let result: Result<T>;
    try {
      result = await fn(...args);
    } catch {
      result = { ok: false, error: 'Something went wrong. Please try again.' };
    } finally {
      busy.current = false;
    }
    if (result.ok) {
      if (mounted.current) setStatus('success');
      const message = typeof options.successMessage === 'function' ? options.successMessage(result.data, args) : options.successMessage;
      if (message) notify({ type: 'success', message });
    } else {
      const message = typeof options.errorMessage === 'function' ? options.errorMessage(result.error) : options.errorMessage ? `${options.errorMessage} ${result.error}` : result.error;
      if (mounted.current) { setStatus('error'); setError(message); }
      notify({ type: 'error', message });
    }
    return result;
  }
  return { run, status, error };
}

export function useSimulatedLoad(ms = 500): boolean {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), Math.max(0, ms));
    return () => window.clearTimeout(timer);
  }, [ms]);
  return loading;
}
