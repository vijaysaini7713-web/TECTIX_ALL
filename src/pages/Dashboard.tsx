import { Link } from "react-router-dom";
import { store } from "../store";
import { Ext, useLoad } from "../ui";
import { useSession } from "../session";

export default function Dashboard() {
  const { me } = useSession();
  const { data, error, reload } = useLoad(() => store!.services());
  return <>
    <header><h1>Main admin</h1><p>{me?.email}</p></header>
    <div className="row">
      <Link className="btn" to="/admin/clients">Manage clients</Link>
      <Link className="btn quiet" to="/admin/links">Edit project links</Link>
      <Link className="btn quiet" to="/activities">View activities</Link>
    </div>
    {error ? <p role="alert">{error} <button onClick={reload}>Retry</button></p>
      : !data ? <p>Loading projects…</p>
      : <p>{data.filter(s => s.admin_url).length} of {data.length} admin links configured. {store?.access ? "Open a project to connect with your Tectix account." : "Local preview uses the existing project logins."}</p>}
    <div className="projects">
      {data?.map(s => <article key={s.key} className="activity on">
        <small>{s.show_on_home ? "On home page" : "Hidden from home"}</small>
        <h2>{s.name}</h2>
        <div className="row">
          {s.admin_url ? <Link className="btn" to={`/admin/open/${s.key}`}>Open admin</Link>
            : <Link className="btn quiet" to="/admin/links">Set up links</Link>}
          <Ext href={s.live_url}>Live</Ext><Ext href={s.phone_url}>Phone</Ext>
        </div>
      </article>)}
    </div>
  </>;
}
