import { useState } from "react";
import { store } from "../store";
import type { Site } from "../types";
import { Field, useAction, useLoad } from "../ui";

export default function SiteContent() {
  const { data, error } = useLoad(() => store!.site());
  return <><h1>Home page title</h1>{error && <p className="note error">{error}</p>}{data && <Edit initial={data} />}</>;
}

function Edit({ initial }: { initial: Site }) {
  const [s, setS] = useState(initial);
  const act = useAction();
  return (
    <form onSubmit={(e) => { e.preventDefault(); void act.run(() => store!.saveSite(s), "Saved"); }}>
      <Field label="Title next to the logo" hint="Phones show only the logo and the buttons."><input value={s.headline} onChange={(e) => setS({ headline: e.target.value })} /></Field>
      <div className="row"><button className="btn" disabled={act.busy}>Save title</button>{act.note}</div>
    </form>
  );
}
