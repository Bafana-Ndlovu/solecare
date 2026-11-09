import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { clearLoggedIn, loginExpired } from '@/lib/local';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

interface AuthState {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  email: string | null;
  /** set when we logged the user out ourselves (30 days passed, or session expired) */
  expiredNotice: boolean;
  clearExpiredNotice: () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [expiredNotice, setExpiredNotice] = useState(false);

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    setProfile((data as Profile | null) ?? null);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      let current = data.session;
      if (current && (await loginExpired())) {
        await supabase.auth.signOut();
        await clearLoggedIn();
        current = null;
        setExpiredNotice(true);
      }
      if (!mounted) return;
      setSession(current);
      await loadProfile(current?.user.id);
      setReady(true);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === 'SIGNED_OUT') setProfile(null);
      // load outside the callback to avoid a Supabase auth deadlock
      setTimeout(() => loadProfile(next?.user.id), 0);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const value = useMemo<AuthState>(
    () => ({
      ready,
      session,
      profile,
      email: session?.user.email ?? null,
      expiredNotice,
      clearExpiredNotice: () => setExpiredNotice(false),
      refreshProfile: () => loadProfile(session?.user.id),
      signOut: async () => {
        await supabase.auth.signOut();
        await clearLoggedIn();
      },
    }),
    [ready, session, profile, expiredNotice, loadProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
