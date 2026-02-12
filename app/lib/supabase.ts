import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Stub para SSR y desarrollo sin env vars
const createStubClient = () => ({
	auth: {
		getSession: async () => ({ data: { session: null }, error: null }),
		onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
		signInWithPassword: async () => ({ data: { user: null, session: null }, error: null }),
		signUp: async () => ({ data: { user: null, session: null }, error: null }),
		signOut: async () => ({ error: null }),
	},
	from: () => ({
		select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }),
	}),
	rpc: async () => ({ data: null, error: null }),
}) as unknown as SupabaseClient<Database>;

// Create typed Supabase client
let supabase: SupabaseClient<Database>;

if (supabaseUrl && supabaseKey && typeof window !== "undefined") {
	supabase = createClient<Database>(supabaseUrl, supabaseKey, {
		auth: {
			autoRefreshToken: true,
			persistSession: true,
			detectSessionInUrl: true,
		},
	});
} else {
	supabase = createStubClient();
}

export { supabase };
export default supabase;
