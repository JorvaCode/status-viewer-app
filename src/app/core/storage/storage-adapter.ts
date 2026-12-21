import { InjectionToken } from '@angular/core';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

type StorageProvider = () => Storage | null;

export interface StorageScope {
  readonly localStorage?: Storage | null;
}

export function resolveBrowserLocalStorage(scope: StorageScope | undefined): Storage | null {
  if (!scope) {
    return null;
  }

  try {
    return scope.localStorage ?? null;
  } catch {
    return null;
  }
}

function getBrowserLocalStorage(): Storage | null {
  return resolveBrowserLocalStorage((globalThis as { window?: StorageScope }).window);
}

export class BrowserStorageAdapter implements StorageAdapter {
  constructor(private readonly getStorage: StorageProvider = getBrowserLocalStorage) {}

  getItem(key: string): string | null {
    try {
      return this.getStorage()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string): void {
    try {
      this.getStorage()?.setItem(key, value);
    } catch {
      // Storage may be unavailable or full; session operations degrade gracefully.
    }
  }

  removeItem(key: string): void {
    try {
      this.getStorage()?.removeItem(key);
    } catch {
      // Storage may be unavailable; session operations degrade gracefully.
    }
  }
}

export const BROWSER_STORAGE = new InjectionToken<StorageAdapter>('BROWSER_STORAGE', {
  providedIn: 'root',
  factory: () => new BrowserStorageAdapter(),
});
