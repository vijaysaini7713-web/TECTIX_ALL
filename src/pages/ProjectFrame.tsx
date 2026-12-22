import { useEffect, useRef, useState } from "react";
import { store } from "../store";
import type { Service } from "../types";

export function ProjectFrame({service:s}:{service:Service}) {
  const frame=useRef<HTMLIFrameElement>(null);
  const [note,setNote]=useState("");
  const url=new URL(s.admin_url);
  const origin=url.origin;
  const enabled=!!store?.access && origin.startsWith("https://");
  if(enabled) url.searchParams.set("tectix","1");
  useEffect(()=>{
    if(!enabled) return;
    let active=true, busy=false;
    const receive=async(event:MessageEvent)=>{
      if(event.origin!==origin || event.source!==frame.current?.contentWindow || event.data?.type!=="tectix-ready" || event.data.project!==s.key || busy) return;
      busy=true;
      try {
        const code=await store!.access!(s.key,origin);
        if(active) frame.current?.contentWindow?.postMessage({type:"tectix-login",project:s.key,code},origin);
      } catch {if(active) setNote("Single sign-on is unavailable. Check the project connection.");}
      finally {busy=false;}
    };
    window.addEventListener("message",receive);
    return ()=>{active=false; window.removeEventListener("message",receive);};
  },[enabled,origin,s.key]);
  return <div className="project-frame">
    {note && <p role="alert">{note}</p>}
    <iframe ref={frame} src={url.href} title={s.name+" admin"} allow="camera; microphone; fullscreen; clipboard-write" />
  </div>;
}
