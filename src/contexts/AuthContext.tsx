import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import { profilesService } from "../services/profilesService";
import type { Profile } from "../types/database";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<Profile>;
  signUp: (input: {
    full_name: string;
    phone: string;
    email: string;
    password: string;
  }) => Promise<Profile>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function makeFakeUser(p: Profile): User {
  return {
    id: p.id,
    app_metadata: {},
    user_metadata: { full_name: p.full_name, phone: p.phone },
    aud: "authenticated",
    created_at: p.created_at,
    email: p.email,
  } as User;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSupabaseProfile = useCallback(async (u: User | null) => {
    if (!u) {
      setProfile(null);
      return null;
    }
    const prof = await profilesService.getProfile(u.id);
    if (prof?.is_blocked) {
      if (supabase) await supabase.auth.signOut();
      setSession(null);
      setUser(null);
      setProfile(null);
      throw new AppError(
        "This account is blocked. Call the store for help.",
        "ACCOUNT_BLOCKED"
      );
    }
    setProfile(prof);
    return prof;
  }, []);

  useEffect(() => {
    if (!supabase) {
      if (!import.meta.env.DEV) {
        setLoading(false);
        return;
      }
      let mounted = true;
      void import("../dev/sampleData")
        .then(({ getDemoDb, getDemoSessionUserId, setDemoSessionUserId }) => {
          if (!mounted) return;
          const uid = getDemoSessionUserId();
          if (uid) {
            const db = getDemoDb();
            const found = db.profiles.find((p) => p.id === uid);
            if (found && !found.is_blocked) {
              setProfile(found);
              setUser(makeFakeUser(found));
            } else {
              setDemoSessionUserId(null);
            }
          }
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
      return () => {
        mounted = false;
      };
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      try {
        await loadSupabaseProfile(data.session?.user ?? null);
      } catch {
        // Blocked user signed out automatically
      } finally {
        if (mounted) setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_ev, sess) => {
      if (!mounted) return;
      setSession(sess);
      setUser(sess?.user ?? null);
      try {
        await loadSupabaseProfile(sess?.user ?? null);
      } catch {
        // Blocked user signed out automatically
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadSupabaseProfile]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<Profile> => {
      const normalized = email.trim().toLowerCase();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalized,
          password,
        });
        if (error) throw toFriendlyError(error);
        const prof = await loadSupabaseProfile(data.user);
        if (!prof) {
          throw new AppError("Profile not found.", "PROFILE_MISSING");
        }
        return prof;
      }

      if (import.meta.env.DEV) {
        const { getDemoDb, setDemoSessionUserId } = await import(
          "../dev/sampleData"
        );
        const db = getDemoDb();
        const found = db.profiles.find(
          (p) => p.email.toLowerCase() === normalized
        );
        if (!found || password.length < 6) {
          throw new AppError(
            "Email or password is wrong. Check both and try again.",
            "INVALID_CREDENTIALS"
          );
        }
        if (found.is_blocked) {
          throw new AppError(
            "This account is blocked. Call the store for help.",
            "ACCOUNT_BLOCKED"
          );
        }
        setDemoSessionUserId(found.id);
        setProfile(found);
        setUser(makeFakeUser(found));
        return found;
      }

      throw new AppError(
        "This store is not configured yet.",
        "STORE_NOT_CONFIGURED"
      );
    },
    [loadSupabaseProfile]
  );

  const signUp = useCallback(
    async (input: {
      full_name: string;
      phone: string;
      email: string;
      password: string;
    }): Promise<Profile> => {
      const normalized = input.email.trim().toLowerCase();
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: normalized,
          password: input.password,
          options: {
            data: {
              full_name: input.full_name.trim(),
              phone: input.phone,
            },
          },
        });
        if (error) throw toFriendlyError(error);
        if (!data.user) {
          throw new AppError("Could not create account.", "SIGNUP_FAILED");
        }
        const prof = await loadSupabaseProfile(data.user);
        return (
          prof || {
            id: data.user.id,
            full_name: input.full_name.trim(),
            phone: input.phone,
            email: normalized,
            role: "customer",
            is_blocked: false,
            preferred_language: "en",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }
        );
      }

      if (import.meta.env.DEV) {
        const { getDemoDb, saveDemoDb, setDemoSessionUserId } = await import(
          "../dev/sampleData"
        );
        const db = getDemoDb();
        if (db.profiles.some((p) => p.email.toLowerCase() === normalized)) {
          throw new AppError(
            "That email is already registered. Log in instead.",
            "EMAIL_EXISTS"
          );
        }
        const now = new Date().toISOString();
        const created: Profile = {
          id: `user-${Date.now()}`,
          full_name: input.full_name.trim(),
          phone: input.phone,
          email: normalized,
          role: "customer",
          is_blocked: false,
          preferred_language: "en",
          created_at: now,
          updated_at: now,
        };
        db.profiles.push(created);
        saveDemoDb(db);
        setDemoSessionUserId(created.id);
        setProfile(created);
        setUser(makeFakeUser(created));
        return created;
      }

      throw new AppError(
        "This store is not configured yet.",
        "STORE_NOT_CONFIGURED"
      );
    },
    [loadSupabaseProfile]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    } else if (import.meta.env.DEV) {
      const { setDemoSessionUserId } = await import("../dev/sampleData");
      setDemoSessionUserId(null);
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (supabase) {
      const siteUrl =
        (import.meta.env.VITE_SITE_URL as string | undefined) ||
        window.location.origin;
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: `${siteUrl}/reset-password` }
      );
      if (error) throw toFriendlyError(error);
      return;
    }
    if (!import.meta.env.DEV) {
      throw new AppError(
        "This store is not configured yet.",
        "STORE_NOT_CONFIGURED"
      );
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    if (supabase) {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw toFriendlyError(error);
      return;
    }
    if (!import.meta.env.DEV) {
      throw new AppError(
        "This store is not configured yet.",
        "STORE_NOT_CONFIGURED"
      );
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const prof = await profilesService.getProfile(user.id);
    if (prof) setProfile(prof);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updatePassword,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
