export type Site = { headline: string };
export type Service = {
  key: string; name: string;
  /** What the home page button opens; phone_url is used on phones when it is set. */
  live_url: string; phone_url: string;
  /** The project's own, original admin page */
  admin_url: string;
  base_url: string; guest_path: string; screen_path: string; admin_path: string;
  client_guest_path: string; client_screen_path: string; show_on_home: boolean; sort_order: number;
};
export type Button = Pick<Service, "key" | "name" | "live_url" | "phone_url">;
export type Client = {
  id: string; name: string; logo_url: string; primary_color: string; accent_color: string;
  contact_name: string; contact_phone: string; is_active: boolean;
};
export type ClientService = {
  client_id: string; service_key: string; enabled: boolean; event_name: string; event_code: string; custom_domain: string;
};
export type Login = { user_id: string; email: string };
export type Me = { email: string; role: "admin" | "client" } | null;

export type Post = {id:string; author:string; message:string; approved:boolean};
export interface Store {
  access?(project:string,origin:string):Promise<string>;
  posts(admin:boolean): Promise<Post[]>;
  submit(author:string,message:string): Promise<void>;
  moderate(id:string,approved:boolean|null): Promise<void>;
  me(): Promise<Me>;
  signIn(email: string, password: string): Promise<Me>;
  signOut(): Promise<void>;
  site(): Promise<Site>;
  saveSite(s: Site): Promise<void>;
  /** Visitors get the public list; admins get everything. */
  services(): Promise<Service[]>;
  /** Only what the home page buttons need; works without signing in. */
  buttons(): Promise<Button[]>;
  saveService(s: Service): Promise<void>;
  clients(): Promise<Client[]>;
  saveClient(c: Omit<Client, "id"> & { id?: string }): Promise<Client>;
  deleteClient(id: string): Promise<void>;
  /** All rows the signed-in user may see. */
  clientServices(clientId?: string): Promise<ClientService[]>;
  saveClientService(cs: ClientService): Promise<void>;
  uploadLogo(file: File): Promise<string>;
  logins(clientId: string): Promise<Login[]>;
  createLogin(clientId: string, email: string, password: string): Promise<void>;
  resetLogin(userId: string, password: string): Promise<void>;
  removeLogin(userId: string): Promise<void>;
}

const join = (base: string, path: string) => (base && path ? base.replace(/\/+$/, "") + path : "");

/** Accepts "site.com/page" as typed and returns a full link, or throws a message the admin can act on. */
export function cleanLink(v: string) {
  const t = v.trim();
  if (!t) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    if (!u.hostname.includes(".") && u.hostname !== "localhost") throw 0;
    return u.href;
  } catch {
    throw new Error(`"${t}" is not a working web address. Copy it from the browser and paste it here.`);
  }
}

/** Links for one client: their own domain if set, and their own event when a code is set. */
export function clientLinks(s: Service, cs: ClientService) {
  if (s.key === "social") return {guest:s.phone_url, screen:s.live_url, admin:s.admin_url};
  const base = cs.custom_domain ? `https://${cs.custom_domain}` : s.base_url;
  const fill = (clientPath: string, plain: string) =>
    clientPath && cs.event_code ? clientPath.replace("{code}", encodeURIComponent(cs.event_code)) : plain;
  return {
    guest: cs.custom_domain || (cs.event_code && s.client_guest_path)
      ? join(base, fill(s.client_guest_path, s.guest_path))
      : s.phone_url || (s.screen_path ? join(base, s.guest_path) : s.live_url),
    screen: !cs.custom_domain && s.screen_path && !(cs.event_code && s.client_screen_path)
      ? s.live_url : join(base, fill(s.client_screen_path, s.screen_path)),
    admin: cs.custom_domain ? join(base, s.admin_path) : s.admin_url,
  };
}
