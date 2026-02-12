import { create } from "zustand";
import { supabase } from "../lib/supabase";
import type { User, Session } from "@supabase/supabase-js";
import type { Profile, UserRole } from "../lib/database.types";

interface AuthState {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  initialized: boolean;
  isAdmin: boolean;
  
  // Actions
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; profile: Profile | null }>;
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setUser: (user: User | null) => void;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  session: null,
  loading: false,
  initialized: false,
  isAdmin: false,

  setUser: (user) => set({ user }),

  initialize: async () => {
    if (get().initialized) return;
    if (typeof window === "undefined") {
      set({ initialized: true, loading: false });
      return;
    }

    set({ loading: true });

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (session?.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();

        set({
          user: session.user,
          profile: profile as Profile | null,
          session,
          isAdmin: profile?.role === "admin",
          loading: false,
          initialized: true,
        });
      } else {
        set({ loading: false, initialized: true });
      }

      // Listen for auth changes
      supabase.auth.onAuthStateChange(async (event, session) => {
        if (session?.user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", session.user.id)
            .single();

          set({
            user: session.user,
            profile: profile as Profile | null,
            session,
            isAdmin: profile?.role === "admin",
          });
        } else {
          set({
            user: null,
            profile: null,
            session: null,
            isAdmin: false,
          });
        }
      });
    } catch (err) {
      console.error("Error initializing auth:", err);
      set({ loading: false, initialized: true });
    }
  },

  signIn: async (email, password) => {
    set({ loading: true });

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        set({ loading: false });
        return { error, profile: null };
      }

      if (data.user) {
        // Bloquear inicio de sesión si el correo no ha sido confirmado
        const maybeUser: any = data.user as any;
        const emailConfirmed = Boolean(maybeUser.email_confirmed_at || maybeUser.confirmed_at);

        if (!emailConfirmed) {
          // Cerrar sesión por seguridad y devolver error claro
          try { await supabase.auth.signOut(); } catch (e) { /* ignore */ }
          set({ loading: false });
          return { error: new Error('Por favor confirma tu correo antes de iniciar sesión.'), profile: null };
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();

        console.log("Profile loaded:", profile);
        console.log("Profile error:", profileError);
        console.log("Profile role:", profile?.role);

        set({
          user: data.user,
          profile: profile as Profile | null,
          session: data.session,
          isAdmin: profile?.role === "admin",
          loading: false,
        });
        
        return { error: null, profile: profile as Profile | null };
      }

      return { error: null, profile: null };
    } catch (err) {
      set({ loading: false });
      return { error: err as Error, profile: null };
    }
  },

  signUp: async (email, password, fullName, phone) => {
    set({ loading: true });

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone: phone || null,
          },
        },
      });

      if (error) {
        set({ loading: false });
        return { error };
      }

      if (data.user) {
        // Esperar que el trigger cree el perfil
        await new Promise((resolve) => setTimeout(resolve, 500));
        
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();

        set({
          user: data.user,
          profile: profile as Profile | null,
          session: data.session,
          isAdmin: false,
          loading: false,
        });
      }

      return { error: null };
    } catch (err) {
      set({ loading: false });
      return { error: err as Error };
    }
  },

  signOut: async () => {
    set({ loading: true });

    try {
      await supabase.auth.signOut();
      set({
        user: null,
        profile: null,
        session: null,
        isAdmin: false,
        loading: false,
      });
    } catch (err) {
      console.error("Error signing out:", err);
      set({ loading: false });
    }
  },

  refreshProfile: async () => {
    const { user } = get();
    if (!user) return;

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    set({
      profile: profile as Profile | null,
      isAdmin: profile?.role === "admin",
    });
  },
}));

export default useAuth;
