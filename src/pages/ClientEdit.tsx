import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { store } from "../store";
import { clientLinks, type Client, type ClientService, type Service } from "../types";
import { Ext, Field, useAction, useLoad } from "../ui";

export default function ClientEdit() {
  const { id = "" } = useParams();
  const { data, error } = useLoad(async () => {
    const [clients, rows, services] = await Promise.all([store!.clients(), store!.clientServices(id), store!.services()]);
    return { client: clients.find((c) => c.id === id), rows, services };
  }, [id]);
  if (error) return <p className="note error">{error}</p>;
  if (!data) return null;
  if (!data.client) return <p>This client no longer exists. <Link to="/admin/clients">Back to clients</Link></p>;
  return (
    <>
      <p><Link to="/admin/clients">All clients</Link></p>
      <Brand initial={data.client} />
      <section>
        <h2>Activities</h2>
        <p>Switch on what this client has booked. They only see these.</p>
        {data.services.map((s) => (
          <Activity key={s.key} service={s} initial={data.rows.find((r) => r.service_key === s.key) ?? { client_id: id, service_key: s.key, enabled: false, event_name: "", event_code: "", custom_domain: "" }} />
        ))}
      </section>
      <Logins clientId={id} />
      <Remove client={data.client} />
    </>
  );
}

function Brand({ initial }: { initial: Client }) {
  const [c, setC] = useState(initial);
  const act = useAction();
  const set = (p: Partial<Client>) => setC({ ...c, ...p });
  const upload = (f?: File) => f && act.run(async () => {
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) throw new Error("Use a PNG, JPG or WebP logo");
    if (f.size > 2 * 1024 * 1024) throw new Error("The logo must be under 2 MB");
    const logo_url = await store!.uploadLogo(f);
    setC((x) => ({ ...x, logo_url }));
  }, "Logo added. Save to keep it.");
  return (
    <form onSubmit={(e) => { e.preventDefault(); void act.run(() => store!.saveClient(c), "Saved"); }}>
      <h1>{c.name || "Client"}</h1>
      <div className="grid">
        <Field label="Client name"><input required value={c.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Contact person"><input value={c.contact_name} onChange={(e) => set({ contact_name: e.target.value })} /></Field>
        <Field label="Phone"><input type="tel" value={c.contact_phone} onChange={(e) => set({ contact_phone: e.target.value })} /></Field>
        <Field label="Logo">
          <span className="logo-pick">{c.logo_url && <img src={c.logo_url} alt="Current logo" />}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => void upload(e.target.files?.[0])} /></span>
        </Field>
        <Field label="Main colour"><input type="color" value={c.primary_color} onChange={(e) => set({ primary_color: e.target.value })} /></Field>
        <Field label="Second colour"><input type="color" value={c.accent_color} onChange={(e) => set({ accent_color: e.target.value })} /></Field>
      </div>
      <label className="check"><input type="checkbox" checked={c.is_active} onChange={(e) => set({ is_active: e.target.checked })} /> Client can use their dashboard</label>
      <div className="row"><button className="btn" disabled={act.busy}>Save client</button>{act.note}</div>
    </form>
  );
}

function Activity({ service: s, initial }: { service: Service; initial: ClientService }) {
  const [row, setRow] = useState(initial);
  const act = useAction();
  const links = clientLinks(s, row);
  const toggle = async () => {
    const next = { ...row, enabled: !row.enabled };
    setRow(next);
    if (!(await act.run(() => store!.saveClientService(next), next.enabled ? "Switched on" : "Switched off"))) setRow(row);
  };
  const cleanDomain = (v: string) => v.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  return (
    <div className={row.enabled ? "activity on" : "activity"}>
      <div className="activity-head">
        <h3>{s.name}</h3>
        {act.note}
        <button type="button" role="switch" aria-checked={row.enabled} aria-label={s.name} className="switch" onClick={() => void toggle()} disabled={act.busy}><span /></button>
      </div>
      {row.enabled && (
        <form onSubmit={(e) => { e.preventDefault(); const next = { ...row, custom_domain: cleanDomain(row.custom_domain) }; setRow(next); void act.run(() => store!.saveClientService(next), "Saved"); }}>
          <div className="grid">
            <Field label="Event name"><input value={row.event_name} onChange={(e) => setRow({ ...row, event_name: e.target.value })} /></Field>
            <Field label="Event code" hint={s.client_guest_path ? "Same code as in the activity’s own admin" : "Not needed for this activity yet"}><input pattern="[A-Za-z0-9_\-]*" title="Letters, numbers, - and _ only" value={row.event_code} onChange={(e) => setRow({ ...row, event_code: e.target.value })} /></Field>
            <Field label="Own domain" hint="Leave empty to use the Tectix subdomain"><input placeholder="photobooth.client.com" value={row.custom_domain} onChange={(e) => setRow({ ...row, custom_domain: e.target.value })} /></Field>
          </div>
          <div className="row">
            <button className="btn" disabled={act.busy}>Save activity</button>
            <Ext href={links.admin}>Open activity admin</Ext>
            <Ext href={links.guest}>Guest link</Ext>
            <Ext href={links.screen}>Event screen</Ext>
            {!links.admin && <small>Add this activity’s live link under Links to get links.</small>}
          </div>
        </form>
      )}
    </div>
  );
}

function Logins({ clientId }: { clientId: string }) {
  const { data, error, reload } = useLoad(() => store!.logins(clientId), [clientId]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [open, setOpen] = useState<{ id: string; mode: "reset" | "remove" } | null>(null);
  const [fresh, setFresh] = useState("");
  const act = useAction();
  const done = async (p: Promise<boolean>) => { if (await p) { setOpen(null); setFresh(""); reload(); } };
  return (
    <section>
      <h2>Client logins</h2>
      {error && <p className="note error">{error}</p>}
      {data?.length === 0 && <p>No login yet. Create one and share it with the client.</p>}
      <ul className="list">
        {data?.map((l) => (
          <li key={l.user_id} className="login-row">
            <span className="grow">{l.email}</span>
            {open?.id !== l.user_id ? (
              <><button type="button" className="btn quiet" onClick={() => setOpen({ id: l.user_id, mode: "reset" })}>Change password</button><button type="button" className="btn quiet" onClick={() => setOpen({ id: l.user_id, mode: "remove" })}>Remove</button></>
            ) : open.mode === "reset" ? (
              <form className="inline" onSubmit={(e) => { e.preventDefault(); void done(act.run(() => store!.resetLogin(l.user_id, fresh), "Password changed")); }}>
                <input type="password" minLength={8} required autoFocus aria-label="New password" placeholder="New password" value={fresh} onChange={(e) => setFresh(e.target.value)} />
                <button className="btn">Change password</button><button type="button" className="btn quiet" onClick={() => setOpen(null)}>Cancel</button>
              </form>
            ) : (
              <><button type="button" className="btn danger" onClick={() => void done(act.run(() => store!.removeLogin(l.user_id), "Login removed"))}>Remove this login</button><button type="button" className="btn quiet" onClick={() => setOpen(null)}>Keep</button></>
            )}
          </li>
        ))}
      </ul>
      <form className="inline" onSubmit={async (e) => { e.preventDefault(); if (await act.run(() => store!.createLogin(clientId, email.trim().toLowerCase(), password), "Login created")) { setEmail(""); setPassword(""); reload(); } }}>
        <input type="email" required aria-label="Client email" placeholder="client@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" required minLength={8} autoComplete="off" aria-label="Password" placeholder="Password, 8 or more letters" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn" disabled={act.busy}>Create login</button>
        {act.note}
      </form>
    </section>
  );
}

function Remove({ client }: { client: Client }) {
  const nav = useNavigate();
  const [ask, setAsk] = useState(false);
  const act = useAction();
  return (
    <section>
      <h2>Delete client</h2>
      <p>This removes {client.name}, its activity settings and its logins. Photos and registrations inside each activity stay.</p>
      <div className="row">
        {ask ? (
          <><button type="button" className="btn danger" disabled={act.busy} onClick={async () => { if (await act.run(() => store!.deleteClient(client.id), "")) nav("/admin/clients"); }}>Delete {client.name}</button><button type="button" className="btn quiet" onClick={() => setAsk(false)}>Keep</button></>
        ) : <button type="button" className="btn quiet" onClick={() => setAsk(true)}>Delete client</button>}
        {act.note}
      </div>
    </section>
  );
}
