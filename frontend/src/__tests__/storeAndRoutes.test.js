import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ROUTES } from '../routes/routePaths';
import uiReducer, { toggleThemeMode } from '../store/slices/uiSlice';

function createMemoryStorage() {
  let store = {};
  return {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => {
      store[key] = String(value);
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
}

describe('ROUTES', () => {
  it('defines expected application paths', () => {
    expect(ROUTES.LOGIN).toBe('/login');
    expect(ROUTES.REGISTER).toBe('/register');
    expect(ROUTES.DASHBOARD).toBe('/dashboard');
    expect(ROUTES.DOCUMENTS).toBe('/documents');
    expect(ROUTES.ACTIONS).toBe('/actions');
  });
});

describe('uiSlice', () => {
  it('toggles theme mode between light and dark', () => {
    const initial = { mode: 'light' };
    const dark = uiReducer(initial, toggleThemeMode());
    expect(dark.mode).toBe('dark');
    const light = uiReducer(dark, toggleThemeMode());
    expect(light.mode).toBe('light');
  });
});

describe('authSlice', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  it('stores and clears user credentials', async () => {
    const { default: authReducer, setCredentials, logout } = await import(
      '../store/slices/authSlice'
    );
    const user = { id: 1, email: 'test@example.com', full_name: 'Test User', roles: ['viewer'] };
    const signedIn = authReducer(
      { user: null, token: null },
      setCredentials({ user, access_token: 'abc.def.ghi' })
    );
    expect(signedIn.user).toEqual(user);
    expect(signedIn.token).toBe('abc.def.ghi');
    expect(localStorage.getItem('access_token')).toBe('abc.def.ghi');

    const signedOut = authReducer(signedIn, logout());
    expect(signedOut.user).toBeNull();
    expect(signedOut.token).toBeNull();
    expect(localStorage.getItem('access_token')).toBeNull();
  });
});
