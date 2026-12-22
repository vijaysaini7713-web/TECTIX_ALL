import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { store } from "./store";
import type { Me } from "./types";

const Ctx = createContext<{ me: Me; ready: boolean; setMe: (m: Me) => void }>({ me: null, ready: false, setMe: () => {} });
export const useSession = () => useContext(Ctx);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me>(null);
  const [ready, setReady] = useState(!store);
  useEffect(() => {
    store?.me().then(setMe).catch(() => setMe(null)).finally(() => setReady(true));
  }, []);
  return <Ctx.Provider value={{ me, ready, setMe }}>{children}</Ctx.Provider>;
}

export function RequireRole({ role, children }: { role: "admin" | "client"; children: ReactNode }) {
  const { me, ready } = useSession();
  if (!ready) return null;
  if (!me) return <Navigate to="/login" replace />;
  if (me.role !== role) return <Navigate to={me.role === "admin" ? "/admin" : "/portal"} replace />;
  return children;
}
