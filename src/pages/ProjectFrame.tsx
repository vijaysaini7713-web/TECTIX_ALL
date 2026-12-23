import { useEffect, useRef, useState } from "react";
import { store } from "../store";
import type { Service } from "../types";

export function ProjectFrame({service:s}:{service:Service}) {
  const frame=useRef<HTMLIFrameElement>(null);
  const [note,setNote]=useState("");
  const apps: Record<string,string>={
    entry:"https://event-rover-pass.lovable.app",
    mosaic:"https://eventapp.co.in",
    photobooth:"https://booth.aiphotobooth4u.com",
    slingshot:"https://slingshotads.com"
  };
  const enabled=!!store?.access && !!apps[s.key] && location.origin==="https://aiphotobooth4u.com";
  const url=new URL(enabled ? apps[s.key]+"/admin?tectix=1" : s.admin_url);
  const origin=url.origin;
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    if(!enabled) return;
    let active=true, busy=false;
    setNote("");
    const timeout=setTimeout(()=>setNote("This project did not confirm sign-in. Please retry."),50000);
    const receive=async(event:MessageEvent)=>{
      if(event.origin!==origin || event.source!==frame.current?.contentWindow || event.data?.project!==s.key) return;
      if(event.data.type==="tectix-connected"){clearTimeout(timeout);setNote("");return;}
      if(event.data.type==="tectix-failed"){clearTimeout(timeout);setNote("Project sign-in failed. Please retry.");return;}
      if(event.data.type!=="tectix-ready" || busy) return;
      busy=true;
      try {
        const code=await store!.access!(s.key,origin);
        if(active) frame.current?.contentWindow?.postMessage({type:"tectix-login",project:s.key,code},origin);
      } catch {if(active) setNote("Single sign-on is unavailable. Check the project connection.");}
      finally {busy=false;}
    };
    window.addEventListener("message",receive);
    return ()=>{active=false; clearTimeout(timeout); window.removeEventListener("message",receive);};
  },[enabled,origin,s.key,attempt]);
  return <div className="project-frame">
    {note && <p role="alert">{note} <button onClick={()=>retry(n=>n+1)}>Retry</button></p>}
    <iframe key={attempt} ref={frame} src={url.href} title={s.name+" admin"} allow="camera; microphone; fullscreen; clipboard-write" />
  </div>;
}
