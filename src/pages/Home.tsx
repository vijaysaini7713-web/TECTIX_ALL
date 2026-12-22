import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import logo from "../logo.png";
import Art from "../Art";
import { seedServices, seedSite } from "../seed";
import { useSession } from "../session";
import { store } from "../store";
import type { Button, Site } from "../types";

// A phone is a small touch screen; tablets, laptops, kiosks and TVs get the main link.
const phoneQuery = "(pointer: coarse) and (max-width: 599px), (pointer: coarse) and (max-height: 499px)";

export default function Home() {
  const { me } = useSession();
  const [site, setSite] = useState<Site>(seedSite);
  const [services, setServices] = useState<Button[] | null>(store ? null : seedServices);
  const [phone, setPhone] = useState(() => matchMedia(phoneQuery).matches);

  useEffect(() => {
    const q = matchMedia(phoneQuery);
    const on = () => setPhone(q.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  useEffect(() => {
    if (!store) return;
    store.site().then(setSite).catch(() => {});
    store.buttons().then(setServices).catch(() => setServices(seedServices));
  }, []);

  return (
    <div className="home">
      <header className="bar">
        <span className="brand-chip"><img src={logo} alt="Tectix. Think. Experiment. Create." /></span>
        <h1>{site.headline}</h1>
        <Link className="login-link" to={me ? (me.role === "admin" ? "/admin" : "/portal") : "/login"}>{me ? "Dashboard" : "Login"}</Link>
      </header>
      <main className="tiles" data-n={services?.length ?? 0}>
        {services?.map((s) => {
          const href = (phone && s.phone_url) || s.live_url || s.phone_url;
          const inside = <><Art scene={s.key} /><strong>{s.name}{!href && <small>Opening soon</small>}</strong></>;
          return href ? (
            <a key={s.key} className={`tile t-${s.key}`} href={href} target="_blank" rel="noopener">{inside}</a>
          ) : (
            <div key={s.key} className={`tile off t-${s.key}`}>{inside}</div>
          );
        })}
      </main>
    </div>
  );
}
