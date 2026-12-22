import { useSession } from "../session";
import { store } from "../store";
import { clientLinks } from "../types";
import { Mark, Ext, Qr, useLoad } from "../ui";

export default function Portal() {
  const { setMe } = useSession();
  const { data, error } = useLoad(async () => {
    const [clients, rows, services] = await Promise.all([store!.clients(), store!.clientServices(), store!.services()]);
    return { client: clients[0], items: services.flatMap((s) => { const row = rows.find((r) => r.service_key === s.key && r.enabled); return row ? [{ s, row, links: clientLinks(s, row) }] : []; }) };
  });
  const c = data?.client;
  return (
    <div className="portal">
      <header className="bar">
        <span className="portal-brand"><Mark size={36} />{c?.logo_url && <img src={c.logo_url} alt="" />}<strong>{c?.name}</strong></span>
        <button type="button" className="btn quiet" onClick={async () => { await store!.signOut(); setMe(null); }}>Sign out</button>
      </header>
      <main>
        <h1>Your event activities</h1>
        {error && <p className="note error">{error}</p>}
        {data && !c && <p>Your dashboard is switched off right now. Contact Tectix to open it again.</p>}
        {c && data.items.length === 0 && <p>No activities are switched on yet. Contact Tectix to add one.</p>}
        {data?.items.map(({ s, row, links }) => (
          <article key={s.key} className="portal-item">
            <div className="grow">
              <h2>{s.name}</h2>
              {row.event_name && <p>{row.event_name}</p>}
              <div className="row">
                {s.key !== "social" && <Ext className="btn" href={links.admin}>Change settings</Ext>}
                <Ext href={links.screen}>Open event screen</Ext>
                <Ext href={links.guest}>Open guest link</Ext>
                {!links.admin && <small>Tectix is still setting this up.</small>}
              </div>
            </div>
            {links.guest && <Qr value={links.guest} label={`Guest QR code for ${s.name}`} />}
          </article>
        ))}
      </main>
    </div>
  );
}
