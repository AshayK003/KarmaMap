import type { Session, User } from '@supabase/supabase-js';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { supabase } from '../lib/supabase';
import type { Profile, UserRole } from '../types/database';
import { logger } from '../utils/logger';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (
    email: string,
    password: string,
    name: string,
    role: UserRole,
    skills?: string[],
  ) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const CACHE_PREFIX = 'karmamap-profile-';

  const fetchProfile = useCallback(async (userId: string) => {
    const cacheKey = `${CACHE_PREFIX}${userId}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      try {
        setProfile(JSON.parse(cached));
      } catch {
        /* ignore stale cache */
      }
    }
    try {
      // Explicit columns (never '*'): migration 30 revokes SELECT(location)
      // from anon/authenticated, and PostgREST '*' expansion would fail on it.
      // Own precise location comes from the get_my_location() RPC instead.
      const { data } = await supabase
        .from('profiles')
        .select(
          'id, role, name, skills, karma_points, streak, bio, portfolio_slug, upi_id, upi_qr_url, created_at, updated_at',
        )
        .eq('id', userId)
        .maybeSingle();
      if (data) {
        setProfile(data);
        sessionStorage.setItem(cacheKey, JSON.stringify(data));
      }
    } catch (err) {
      logger.error('Failed to fetch profile:', err);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      sessionStorage.removeItem(`${CACHE_PREFIX}${user.id}`);
      await fetchProfile(user.id);
    }
  }, [user, fetchProfile]);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
        setUser(data.session?.user ?? null);
        if (data.session?.user) {
          fetchProfile(data.session.user.id);
        }
      })
      // Offline/sandboxed boot must not leave protected routes spinning forever.
      .catch((err) => logger.error('Failed to restore session:', err))
      .finally(() => setLoading(false));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      setUser(sess?.user ?? null);
      if (sess?.user) fetchProfile(sess.user.id);
      else {
        setProfile(null);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [fetchProfile]);

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      name: string,
      role: UserRole,
      skills: string[] = [],
    ) => {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name, skills, role },
        },
      });

      // No follow-up profile write: the handle_new_user trigger creates the
      // profile from signup metadata (name/role/skills). A client-side update
      // of `role` would be rejected by the privileged-column guard anyway.

      return { error: error as Error | null };
    },
    [],
  );

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error: error as Error | null };
    } catch (err) {
      return { error: err as Error };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      logger.error('Sign out failed:', err);
    }
    // Clear local auth state unconditionally: the onAuthStateChange event may
    // never arrive when offline, which would leave authed nav visible.
    setUser(null);
    setSession(null);
    setProfile(null);
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);
      if (key?.startsWith(CACHE_PREFIX)) {
        sessionStorage.removeItem(key);
      }
    }
  }, []);

  const value = useMemo(
    () => ({ user, session, profile, loading, signUp, signIn, signOut, refreshProfile }),
    [user, session, profile, loading, signUp, signIn, signOut, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
