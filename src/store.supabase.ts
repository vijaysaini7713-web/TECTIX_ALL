import { createClient } from "@supabase/supabase-js";
import type { Button, Client, ClientService, Login, Me, Service, Site, Store } from "./types";

export function supabaseStore(url: string, key: string): Store {
  const db = createClient(url, key);
  const ok = <T,>(r: { data: T; error: { message: string } | null }) => {
    if (r.error) throw new Error(r.error.message);
    return r.data;
  };
  const loginAction = async (body: object) => {
    const { data, error } = await db.functions.invoke("manage-client-login", { body });
    if (data?.error) throw new Error(data.error);
    if (error) throw new Error("Could not reach the login service. Please try again.");
  };
  const me = async (): Promise<Me> => {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return null;
    const row = ok(await db.from("user_roles").select("role").eq("user_id", session.user.id).maybeSingle());
    return row ? { email: session.user.email ?? "", role: row.role } : null;
  };
  return {
    me,
    async access(project,origin) {
      const {data,error}=await db.functions.invoke("project-access",{body:{project,origin}});
      if(error || !data?.code) throw Error("Project unavailable");
      return data.code;
    },
    async posts(admin) {
      let q=db.from("wall_posts").select("id,author,message,approved");
      if (!admin) q=q.eq("approved",true);
      return ok(await q.order("approved").order("created_at",{ascending:false}).limit(100)) ?? [];
    },
    async submit(author,message) { ok(await db.from("wall_posts").insert({author,message})); },
    async moderate(id,approved) {
      const q=approved===null ? db.from("wall_posts").delete() : db.from("wall_posts").update({approved});
      ok(await q.eq("id",id).select("id").single());
    },
    async signIn(email, password) {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message === "Invalid login credentials" ? "Wrong email or password" : error.message);
      const m = await me();
      if (!m) {
        await db.auth.signOut();
        throw new Error("This account has no access yet. Ask Tectix to set it up.");
      }
      return m;
    },
    signOut: async () => { await db.auth.signOut(); },
    site: async () => ok(await db.from("site_settings").select("headline").eq("id", 1).single()) as Site,
    saveSite: async (s) => { ok(await db.from("site_settings").update({ ...s, updated_at: new Date().toISOString() }).eq("id", 1)); },
    buttons: async () => ok(await db.from("services").select("key,name,live_url,phone_url").eq("show_on_home", true).order("sort_order")) as Button[],
    services: async () => ok(await db.from("services").select("*").order("sort_order")) as Service[],
    saveService: async ({ key: k, ...rest }) => { ok(await db.from("services").update(rest).eq("key", k)); },
    clients: async () => ok(await db.from("clients").select("*").order("created_at", { ascending: false })) as Client[],
    async saveClient({ id, name, logo_url, primary_color, accent_color, contact_name, contact_phone, is_active }) {
      const row = { name, logo_url, primary_color, accent_color, contact_name, contact_phone, is_active };
      const q = id ? db.from("clients").update(row).eq("id", id) : db.from("clients").insert(row);
      return ok(await q.select().single()) as Client;
    },
    async deleteClient(id) {
      // Remove the logins first, otherwise the auth accounts would stay behind
      for (const l of await this.logins(id)) await loginAction({ action: "remove", userId: l.user_id });
      ok(await db.from("clients").delete().eq("id", id));
    },
    async clientServices(clientId) {
      let q = db.from("client_services").select("*");
      if (clientId) q = q.eq("client_id", clientId);
      return ok(await q) as ClientService[];
    },
    saveClientService: async (cs) => { ok(await db.from("client_services").upsert(cs)); },
    async uploadLogo(file) {
      const path = `${crypto.randomUUID()}.${file.name.split(".").pop()?.toLowerCase() || "png"}`;
      ok(await db.storage.from("client-logos").upload(path, file, { contentType: file.type }));
      return db.storage.from("client-logos").getPublicUrl(path).data.publicUrl;
    },
    logins: async (clientId) => ok(await db.from("user_roles").select("user_id,email").eq("client_id", clientId)) as Login[],
    createLogin: (clientId, email, password) => loginAction({ action: "create", clientId, email, password }),
    resetLogin: (userId, password) => loginAction({ action: "reset", userId, password }),
    removeLogin: (userId) => loginAction({ action: "remove", userId }),
  };
}
