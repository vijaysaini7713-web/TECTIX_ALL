import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { store } from "../store";
import { useAction, useLoad } from "../ui";

export default function Clients() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const act = useAction();
  const { data, error } = useLoad(async () => {
    const [clients, rows, services] = await Promise.all([store!.clients(), store!.clientServices(), store!.services()]);
    return { clients, rows, services };
  });
  const add = () => act.run(async () => {
    const c = await store!.saveClient({ name: name.trim(), logo_url: "", primary_color: "#214397", accent_color: "#d2232a", contact_name: "", contact_phone: "", is_active: true });
    nav(`/admin/clients/${c.id}`);
  }, "");
  return (
    <>
      <h1>Clients</h1>
      <form className="inline" onSubmit={(e) => { e.preventDefault(); void add(); }}>
        <input aria-label="New client name" placeholder="New client name" required value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn" disabled={act.busy || !name.trim()}>Add client</button>
        {act.note}
      </form>
      {error && <p className="note error">{error}</p>}
      {data && data.clients.length === 0 && <p>No clients yet. Add the first one above, then choose its activities.</p>}
      <ul className="list">
        {data?.clients.map((c) => {
          const on = data.services.filter((s) => data.rows.some((r) => r.client_id === c.id && r.service_key === s.key && r.enabled));
          return (
            <li key={c.id}>
              <Link to={`/admin/clients/${c.id}`}>
                <span className="swatch" style={{ background: c.primary_color }}>{c.logo_url ? <img src={c.logo_url} alt="" /> : c.name[0]}</span>
                <span className="grow"><strong>{c.name}</strong><small>{on.length ? on.map((s) => s.name).join(", ") : "No activities switched on"}</small></span>
                {!c.is_active && <span className="tag">Access off</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
