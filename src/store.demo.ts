import type { Client, ClientService, Login, Me, Store } from "./types";
import { seedServices, seedSite } from "./seed";

/** Preview data. Home page links are remembered in this browser; clients and logins reset on reload. */
export function demoStore(): Store {
  const id = () => crypto.randomUUID();
  const KEY = "tectix-links-1";
  let site = seedSite;
  let services = seedServices;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved) ({ site, services } = saved);
  } catch { /* storage blocked: start from the sample */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ site, services })); } catch { /* not saved */ } };
  const c1: Client = { id: id(), name: "Sample Motors", logo_url: "", primary_color: "#0b6e4f", accent_color: "#f2a900", contact_name: "Event team", contact_phone: "", is_active: true };
  let clients: Client[] = [c1, { ...c1, id: id(), name: "Sample Wedding Co", primary_color: "#8a1c4a", accent_color: "#e0a458" }];
  let cs: ClientService[] = [
    { client_id: c1.id, service_key: "photobooth", enabled: true, event_name: "Dealer Meet", event_code: "dealer-meet", custom_domain: "" },
    { client_id: c1.id, service_key: "entry", enabled: true, event_name: "Dealer Meet", event_code: "DM26", custom_domain: "entry.samplemotors.example" },
  ];
  let logins: (Login & { client_id: string })[] = [{ user_id: id(), email: "client@example.com", client_id: c1.id }];
  let posts: import("./types").Post[]=[];
  let who: Me = null;
  const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), 120));
  const mine = () => (who?.role === "client" ? logins.find((l) => l.email === who!.email)?.client_id : undefined);
  return {
    posts: admin=>wait(posts.filter(p=>p.approved || admin)),
    async submit(author,message){ posts.unshift({id:id(),author,message,approved:false}); },
    async moderate(key,approved){ posts=approved===null ? posts.filter(p=>p.id!==key) : posts.map(p=>p.id===key?{...p,approved}:p); },
    me: () => wait(who),
    async signIn(email) {
      const login = logins.find((l) => l.email === email);
      who = login ? { email, role: "client" } : { email: "admin@example.com", role: "admin" };
      return wait(who);
    },
    async signOut() { who = null; },
    site: () => wait(site),
    async saveSite(s) { site = s; keep(); await wait(0); },
    buttons: () => wait(services.filter((s) => s.show_on_home).sort((a, b) => a.sort_order - b.sort_order)),
    services: () => wait([...services].sort((a, b) => a.sort_order - b.sort_order)),
    async saveService(s) { services = services.map((x) => (x.key === s.key ? s : x)); keep(); await wait(0); },
    clients: () => wait(clients.filter((c) => !mine() || c.id === mine())),
    async saveClient(c) {
      const row = { ...c, id: c.id ?? id() };
      clients = c.id ? clients.map((x) => (x.id === c.id ? row : x)) : [row, ...clients];
      return wait(row);
    },
    async deleteClient(cid) { clients = clients.filter((c) => c.id !== cid); cs = cs.filter((x) => x.client_id !== cid); logins = logins.filter((l) => l.client_id !== cid); },
    clientServices: (cid) => wait(cs.filter((x) => (!cid || x.client_id === cid) && (!mine() || (x.client_id === mine() && x.enabled)))),
    async saveClientService(row) { cs = [...cs.filter((x) => !(x.client_id === row.client_id && x.service_key === row.service_key)), row]; await wait(0); },
    uploadLogo: (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f); }),
    logins: (cid) => wait(logins.filter((l) => l.client_id === cid)),
    async createLogin(client_id, email) {
      if (logins.some((l) => l.email === email)) throw new Error("This email already has a login");
      logins = [...logins, { user_id: id(), email, client_id }]; await wait(0);
    },
    async resetLogin() { await wait(0); },
    async removeLogin(uid) { logins = logins.filter((l) => l.user_id !== uid); await wait(0); },
  };
}
