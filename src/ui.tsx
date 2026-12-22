import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import qrcode from "qrcode-generator";

export const Mark = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 975 975" aria-hidden="true">
    <path fill="var(--blue)" d="M0 0H975V975H388V376H717V212H0Z" />
    <path fill="var(--red)" d="M0 376H212V975H0Z" />
  </svg>
);

export function Qr({ value, label }: { value: string; label: string }) {
  const { n, path } = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(value);
    q.make();
    const n = q.getModuleCount();
    let path = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
    return { n, path };
  }, [value]);
  return (
    <svg className="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#fff" />
      <path d={path} fill="#0c182c" />
    </svg>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Ext({ href, className = "btn quiet", children }: { href: string; className?: string; children: ReactNode }) {
  if (!/^https?:\/\//.test(href)) return null;
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

/** Loads data and exposes an error message the page can show. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    setError("");
    fn().then((d) => live && setData(d)).catch((e) => live && setError(e.message || "Could not load. Check your connection and reload."));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { data, error, setData, reload: () => setN((x) => x + 1) };
}

/** Runs a save and reports the result next to the button that started it. */
export function useAction() {
  const [state, setState] = useState<{ busy: boolean; ok: string; error: string }>({ busy: false, ok: "", error: "" });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    clearTimeout(timer.current);
    setState({ busy: true, ok: "", error: "" });
    try {
      await fn();
      setState({ busy: false, ok, error: "" });
      timer.current = setTimeout(() => setState((s) => ({ ...s, ok: "" })), 3000);
      return true;
    } catch (e) {
      setState({ busy: false, ok: "", error: e instanceof Error ? e.message : "Something went wrong. Try again." });
      return false;
    }
  };
  const note = <span role="status" className={state.error ? "note error" : "note"}>{state.error || state.ok}</span>;
  return { ...state, run, note };
}
