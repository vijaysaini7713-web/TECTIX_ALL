import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useSession } from "../session";
import { isDemo, store } from "../store";
import { Field, Mark, useAction } from "../ui";

export default function Login() {
  const { me, setMe } = useSession();
  const [email, setEmail] = useState(isDemo ? "admin@example.com" : "");
  const [password, setPassword] = useState(isDemo ? "preview" : "");
  const act = useAction();
  if (me) return <Navigate to={me.role === "admin" ? "/admin" : "/portal"} replace />;
  return (
    <main className="login">
      <Link to="/activities" aria-label="Back to home page"><Mark size={52} /></Link>
      <h1>Sign in</h1>
      {store ? (
        <form onSubmit={(e) => { e.preventDefault(); void act.run(async () => setMe(await store!.signIn(email.trim(), password)), ""); }}>
          {isDemo && <p className="hint">Preview: press Sign in for the master admin. Use client@example.com to see what a client sees.</p>}
          <Field label="Email"><input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password"><input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <button className="btn" disabled={act.busy}>{act.busy ? "Signing in…" : "Sign in"}</button>
          {act.note}
        </form>
      ) : (
        <p>The database is not connected yet. Add the two Supabase values from <code>.env.example</code> to your hosting settings, then deploy again.</p>
      )}
    </main>
  );
}
