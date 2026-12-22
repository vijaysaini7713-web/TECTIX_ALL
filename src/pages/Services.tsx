import { useState } from "react";
import { store } from "../store";
import { cleanLink, type Service } from "../types";
import { Ext, Field, useAction, useLoad } from "../ui";

export default function Services() {
  const { data, error } = useLoad(() => store!.services());
  return (
    <>
      <h1>Links</h1>
      <p>One place for every live link and admin link. The home page buttons and the admin menu use these.</p>
      {error && <p className="note error">{error}</p>}
      {data?.map((s) => <Edit key={s.key} initial={s} />)}
    </>
  );
}

function Edit({ initial }: { initial: Service }) {
  const [s, setS] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const act = useAction();
  const set = (p: Partial<Service>) => setS({ ...s, ...p });
  const save = () => act.run(async () => {
    const native = s.key === "social";
    const live_url = native ? "" : cleanLink(s.live_url);
    const phone_url = native ? "" : cleanLink(s.phone_url);
    // Client dashboards build their links from the same site
    const main = live_url || phone_url;
    const base_url = main ? new URL(main).origin : "";
    const next = { ...s, live_url, phone_url, base_url, admin_url: native ? "" : (s.admin_url === saved.base_url + s.admin_path ? "" : cleanLink(s.admin_url)) || (base_url && base_url + s.admin_path) };
    await store!.saveService(next);
    if (native) Object.assign(next, {live_url:s.live_url, phone_url:s.phone_url, admin_url:s.admin_url});
    setS(next);
    setSaved(next);
  }, "Saved");
  return (
    <form className="activity on" noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2>{saved.name}</h2>
      {s.key === "social" ? <p>Built into Tectix. Review submissions under Social Wall.</p> : <>
      <Field label="Live link"><input inputMode="url" autoCapitalize="none" spellCheck={false} placeholder="photobooth.yourdomain.com" value={s.live_url} onChange={(e) => set({ live_url: e.target.value })} /></Field>
      <Field label="Different link on phones" hint="Optional. Leave empty to open the same link everywhere."><input inputMode="url" autoCapitalize="none" spellCheck={false} value={s.phone_url} onChange={(e) => set({ phone_url: e.target.value })} /></Field>
      <Field label="Admin link" hint="This page opens inside the Tectix admin"><input inputMode="url" autoCapitalize="none" spellCheck={false} value={s.admin_url} onChange={(e) => set({ admin_url: e.target.value })} /></Field>
      </>}
      <div className="grid two">
        <Field label="Button name"><input value={s.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Position"><input type="number" value={s.sort_order} onChange={(e) => set({ sort_order: Number(e.target.value) })} /></Field>
      </div>
      <label className="check"><input type="checkbox" checked={s.show_on_home} onChange={(e) => set({ show_on_home: e.target.checked })} /> Show this button on the home page</label>
      <div className="row"><button className="btn" disabled={act.busy || !s.name.trim()}>Save button</button><Ext href={saved.live_url}>Test link</Ext><Ext href={saved.phone_url}>Test phone link</Ext>{act.note}</div>
    </form>
  );
}
