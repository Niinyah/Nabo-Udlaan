import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as authService from '@/services/auth';
import type { User } from '@/types';

type AuthState = {
  /** True while the saved login is being read on app start. */
  loading: boolean;
  user: User | null;
  login: typeof authService.login;
  signUp: typeof authService.signUp;
  logout: typeof authService.logout;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Read the saved login (if any) when the app starts.
    authService.getSession().then((s) => {
      setSession(s);
      setLoading(false);
    });
    // 2. Keep up to date when the user logs in or out.
    return authService.onAuthChange(setSession);
  }, []);

  const user = useMemo(() => (session ? authService.userFromSession(session.user) : null), [session]);

  const value = useMemo(
    () => ({ loading, user, login: authService.login, signUp: authService.signUp, logout: authService.logout }),
    [loading, user],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** For screens behind the login guard. */
export function useCurrentUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('Ikke logget ind');
  return user;
}
