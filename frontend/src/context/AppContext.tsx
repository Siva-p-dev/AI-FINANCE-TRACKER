import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setOnUnauthorized } from '../services/api.ts';
import type { DateRange, UserProfile } from '../types/finance.ts';
import {
  formatRangeLabel,
  getCurrentMonth,
  getMonthStartISO,
  getTodayISO,
} from '../shared/financeConstants.ts';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  user: UserProfile | null;
  profile: UserProfile | null;
  authLoading: boolean;
  selectedMonth: string;
  setSelectedMonth: (m: string) => void;
  dateRange: DateRange;
  setDateRange: (range: DateRange) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  refreshProfile: () => Promise<void>;
  loginUser: (email: string, password: string, rememberMe?: boolean) => Promise<UserProfile>;
  registerUser: (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string,
  ) => Promise<void>;
  signOutUser: () => Promise<void>;
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: number) => void;
  dataVersion: number;
  bumpDataVersion: () => void;
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
  const [dateRange, setDateRangeState] = useState<DateRange>(() => {
    const startDate = getMonthStartISO();
    const endDate = getTodayISO();
    return {
      startDate,
      endDate,
      label: formatRangeLabel(startDate, endDate),
    };
  });

  const setDateRange = useCallback((range: DateRange) => {
    setDateRangeState(range);
    if (range.endDate && /^\d{4}-\d{2}-\d{2}$/.test(range.endDate)) {
      setSelectedMonth(range.endDate.slice(0, 7));
    } else if (range.startDate && /^\d{4}-\d{2}-\d{2}$/.test(range.startDate)) {
      setSelectedMonth(range.startDate.slice(0, 7));
    } else {
      setSelectedMonth(getCurrentMonth());
    }
  }, []);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('finwise_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [dataVersion, setDataVersion] = useState(0);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('finwise_theme', theme);
  }, [theme]);

  const refreshProfile = useCallback(async () => {
    try {
      const { user } = await api.getProfile();
      setProfile(user);
      if (user.themePreference === 'dark' || user.themePreference === 'light') {
        setTheme(user.themePreference);
      }
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      setProfile(null);
      notify('error', 'Your session expired. Please sign in again.');
    });
  }, [notify]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { user } = await api.getProfile();
        if (active) {
          setProfile(user);
          if (user.themePreference === 'dark' || user.themePreference === 'light') {
            setTheme(user.themePreference);
          }
        }
      } catch {
        if (active) {
          setProfile(null);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loginUser = useCallback(
    async (email: string, password: string, rememberMe = true): Promise<UserProfile> => {
      const { user } = await api.login({ email, password, rememberMe });
      setProfile(user);
      if (user.themePreference === 'dark' || user.themePreference === 'light') {
        setTheme(user.themePreference);
      }
      notify('success', `Welcome back, ${user.fullName || user.email}.`);
      return user;
    },
    [notify],
  );

  const registerUser = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      confirmPassword: string,
    ): Promise<void> => {
      await api.register({ fullName, email, password, confirmPassword });
      notify('success', 'Account created successfully! Please sign in.');
    },
    [notify],
  );

  const signOutUser = useCallback(async () => {
    try {
      await api.logout();
      setProfile(null);
      notify('info', 'Signed out successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to sign out');
    }
  }, [notify]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (profile) {
        api.updateProfile({ themePreference: next }).catch(() => undefined);
      }
      return next;
    });
  }, [profile]);

  const bumpDataVersion = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const currency = profile?.currency ?? 'INR';

  return (
    <AppContext.Provider
      value={{
        user: profile,
        profile,
        authLoading,
        selectedMonth,
        setSelectedMonth,
        dateRange,
        setDateRange,
        theme,
        toggleTheme,
        currency,
        refreshProfile,
        loginUser,
        registerUser,
        signOutUser,
        toasts,
        notify,
        dismissToast,
        dataVersion,
        bumpDataVersion,
        quickAddOpen,
        setQuickAddOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
