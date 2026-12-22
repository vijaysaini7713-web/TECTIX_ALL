import { localStore } from "./store.local";
import type { Store } from "./types";
import { demoStore } from "./store.demo";
import { supabaseStore } from "./store.supabase";

export const isDemo = import.meta.env.VITE_DEMO === "1";
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** null when the site has not been connected to a database yet */
const backend: Store | null = import.meta.env.MODE === "desktop" ? localStore : isDemo ? demoStore() : url && key ? supabaseStore(url, key) : null;

export const wallUrl = (path:string) => new URL(isDemo ? "#" + path : path, location.hostname==="aiphotobooth4u.com" && !path.startsWith("/admin") ? "https://social.aiphotobooth4u.com" : location.href).href;
function nativeLinks<T extends {key:string}>(s:T):T {
  return s.key !== "social" ? s : {...s, live_url:wallUrl("/wall"), phone_url:wallUrl("/submit"), admin_url:wallUrl("/admin/open/social")};
}
export const store: Store | null = backend && new Proxy(backend,{
  get(target,prop,receiver) {
    if(prop==="services") return async()=> (await target.services()).map(nativeLinks);
    if(prop==="buttons") return async()=> (await target.buttons()).map(nativeLinks);
    return Reflect.get(target,prop,receiver);
  }
});
