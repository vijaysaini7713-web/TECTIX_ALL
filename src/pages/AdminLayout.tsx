import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useSession } from "../session";
import { store } from "../store";
import { Mark, useLoad } from "../ui";

export default function AdminLayout() {
  const { setMe } = useSession();
  const { pathname } = useLocation();
  const { data } = useLoad(() => store!.services(), [pathname]); // names stay right after a change under Links
  return (
    <div className="admin">
      <nav className="side" aria-label="Admin">
        <Link to="/activities" className="side-brand"><Mark size={52} /></Link>
        <NavLink end to="/admin">Main admin</NavLink>
        {data?.map((s) => <NavLink key={s.key} to={`/admin/open/${s.key}`}>{s.name}</NavLink>)}
        <hr />
        <NavLink to="/admin/links">Links</NavLink>
        <NavLink to="/admin/clients">Clients</NavLink>
        <NavLink to="/admin/home-page">Title</NavLink>
        <button type="button" onClick={async () => { await store!.signOut(); setMe(null); }}>Sign out</button>
      </nav>
      <main><Outlet /></main>
    </div>
  );
}
