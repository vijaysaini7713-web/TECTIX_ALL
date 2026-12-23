import { ProjectFrame } from "./ProjectFrame";
import { Link, useParams } from "react-router-dom";
import { isDemo, store } from "../store";
import { Ext, useAction, useLoad } from "../ui";

// The online preview is not allowed to show other websites inside itself; the real site is.
const blocked = isDemo && window.self !== window.top;

/** Shows a project's own admin, unchanged, inside the Tectix admin */
export default function OpenAdmin() {
  const { key = "" } = useParams();
  const { data, error } = useLoad(async () => (await store!.services()).find((s) => s.key === key) ?? Promise.reject(new Error("Project not found. Choose another project from the menu.")), [key]);
  const act = useAction();
  if (error) return <p className="note error">{error}</p>;
  if (!data || data.key !== key) return null;
  return (
    <div className="open-admin">
      <div className="row open-bar">
        <h1>{data.name}</h1>
        <Ext className="btn" href={data.live_url}>Open live link</Ext>
        <Ext href={data.phone_url}>Open phone link</Ext>
        {(data.live_url || data.phone_url) && <button type="button" className="btn quiet" onClick={() => void act.run(() => navigator.clipboard.writeText(data.phone_url || data.live_url), "Copied")}>Copy guest link</button>}
        <Link className="btn quiet" target="_blank" rel="noopener" to={`/admin/open/${data.key}`}>Admin in new tab</Link>
        {act.note}
      </div>
      {!data.admin_url ? <p>This one is not live yet. Add its links under <Link to="/admin/links">Links</Link>.</p>
        : blocked ? <p>On your real website the original {data.name} admin opens right here. This preview cannot show other websites, so use Admin in new tab.</p>
        : <ProjectFrame key={data.admin_url} service={data} />}
    </div>
  );
}
