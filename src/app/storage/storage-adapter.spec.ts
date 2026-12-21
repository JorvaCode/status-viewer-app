import { TestBed } from '@angular/core/testing';
import {
  BROWSER_STORAGE,
  BrowserStorageAdapter,
  resolveBrowserLocalStorage,
} from './storage-adapter';

class FakeStorage implements Storage {
  private readonly items = new Map<string, string>();

  get length(): number {
    return this.items.size;
  }

  clear(): void {
    this.items.clear();
  }

  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.items.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.items.delete(key);
  }

  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
}

describe('resolveBrowserLocalStorage', () => {
  it('should return null when no browser scope is available (SSR)', () => {
    expect(resolveBrowserLocalStorage(undefined)).toBeNull();
  });

  it('should return null when the scope has no localStorage', () => {
    expect(resolveBrowserLocalStorage({})).toBeNull();
    expect(resolveBrowserLocalStorage({ localStorage: null })).toBeNull();
  });

  it('should return the storage when available', () => {
    const storage = new FakeStorage();

    expect(resolveBrowserLocalStorage({ localStorage: storage })).toBe(storage);
  });

  it('should return null when accessing localStorage throws', () => {
    const scope = {
      get localStorage(): Storage | null {
        throw new Error('Storage access denied');
      },
    };

    expect(resolveBrowserLocalStorage(scope)).toBeNull();
  });
});

describe('BrowserStorageAdapter', () => {
  it('should delegate getItem, setItem and removeItem to the provided storage', () => {
    const storage = new FakeStorage();
    const adapter = new BrowserStorageAdapter(() => storage);

    adapter.setItem('jwt', 'token-123');
    expect(adapter.getItem('jwt')).toBe('token-123');
    expect(storage.getItem('jwt')).toBe('token-123');

    adapter.removeItem('jwt');
    expect(adapter.getItem('jwt')).toBeNull();
    expect(storage.getItem('jwt')).toBeNull();
  });

  it('should degrade gracefully when no storage is available', () => {
    const adapter = new BrowserStorageAdapter(() => null);

    expect(adapter.getItem('jwt')).toBeNull();
    expect(() => adapter.setItem('jwt', 'token-123')).not.toThrow();
    expect(() => adapter.removeItem('jwt')).not.toThrow();
  });

  it('should degrade gracefully when resolving storage throws', () => {
    const adapter = new BrowserStorageAdapter(() => {
      throw new Error('Storage access denied');
    });

    expect(adapter.getItem('jwt')).toBeNull();
    expect(() => adapter.setItem('jwt', 'token-123')).not.toThrow();
    expect(() => adapter.removeItem('jwt')).not.toThrow();
  });

  it('should degrade gracefully when a storage operation throws', () => {
    const brokenStorage = {
      getItem: () => {
        throw new Error('getItem failed');
      },
      setItem: () => {
        throw new Error('setItem failed');
      },
      removeItem: () => {
        throw new Error('removeItem failed');
      },
    } as unknown as Storage;
    const adapter = new BrowserStorageAdapter(() => brokenStorage);

    expect(adapter.getItem('jwt')).toBeNull();
    expect(() => adapter.setItem('jwt', 'token-123')).not.toThrow();
    expect(() => adapter.removeItem('jwt')).not.toThrow();
  });

  it('should use window.localStorage by default and clean up after the test', () => {
    const adapter = new BrowserStorageAdapter();
    const key = 'browser-storage-adapter-test';

    try {
      adapter.setItem(key, 'value');
      expect(adapter.getItem(key)).toBe('value');
      adapter.removeItem(key);
      expect(adapter.getItem(key)).toBeNull();
    } finally {
      window.localStorage.removeItem(key);
    }
  });

  it('should create a BrowserStorageAdapter through the default BROWSER_STORAGE provider', () => {
    expect(TestBed.inject(BROWSER_STORAGE)).toBeInstanceOf(BrowserStorageAdapter);
  });
});
