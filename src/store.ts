import type { Store } from "./types";
import { demoStore } from "./store.demo";
import { supabaseStore } from "./store.supabase";

export const isDemo = import.meta.env.VITE_DEMO === "1";
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** null when the site has not been connected to a database yet */
export const store: Store | null = isDemo ? demoStore() : url && key ? supabaseStore(url, key) : null;
