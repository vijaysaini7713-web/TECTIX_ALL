import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { store, wallUrl } from "../store";
import { Mark, Ext, Field, Qr, useAction, useLoad } from "../ui";

export function Submit() {
  const act = useAction();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  return <main className="login">
    <Link to="/activities"><Mark size={48} /> All activities</Link>
    <h1>Social Wall</h1>
    <p>Share a message with everyone at the event. Approved posts appear on the public screen.</p>
    <form onSubmit={e=>{
      e.preventDefault();
      void act.run(async()=>{
        await store!.submit(name.trim(),message.trim());
        setMessage("");
      },"Sent for approval");
    }}>
      <Field label="Display name"><input required maxLength={50} value={name} onChange={e=>setName(e.target.value)} /></Field>
      <Field label="Message"><textarea required rows={5} maxLength={280} value={message} onChange={e=>setMessage(e.target.value)} /></Field>
      <button className="btn" disabled={!store || act.busy || !name.trim() || !message.trim()}>Send message</button>
      {act.note}
      {!store && <p>Connect the database to accept messages.</p>}
    </form>
    <Link to="/wall">See the wall →</Link>
  </main>;
}

export function Wall({admin=false}:{admin?:boolean}) {
  const {data,error,reload}=useLoad(()=>store ? store.posts(admin) : Promise.resolve([]),[admin]);
  const act=useAction();
  useEffect(()=>{
    const timer=setInterval(reload,5000);
    return ()=>clearInterval(timer);
  },[]);
  return <div className={admin?"moderate":"wall"}>
    <header className="row">
      <Mark size={42} /><div className="grow"><h1>Social Wall</h1>
        {admin ? <p>Review messages before they go live.</p> : <Link to="/submit">Add your message →</Link>}
      </div>
      {admin ? <><Ext href={wallUrl("/wall")}>Open screen</Ext><Ext href={wallUrl("/submit")}>Guest form</Ext></>
        : location.hostname === "127.0.0.1" ? <small>Local preview · This PC only</small> : <Qr value={wallUrl("/submit")} label="Scan to submit a message"/>}
    </header>
    {act.note}
    {error && <p role="alert">{error}</p>}
    {!error && data?.length===0 && <p>{admin?"No messages yet.":"Be the first to share a message."}</p>}
    <div className="projects">{data?.map(post=><article key={post.id}>
      <p>{post.message}</p><strong>{post.author}</strong>
      {admin && <div className="row">
        <small>{post.approved?"Live":"Pending"}</small>
        <button className="btn" disabled={act.busy} onClick={()=>void act.run(async()=>{
          await store!.moderate(post.id,!post.approved); reload();
        },"Updated")}>{post.approved?"Hide":"Approve"}</button>
        <button className="btn quiet" disabled={act.busy} onClick={()=>{
          if(confirm("Delete this message?")) void act.run(async()=>{ await store!.moderate(post.id,null); reload(); },"Deleted");
        }}>Delete</button>
      </div>}
    </article>)}</div>
  </div>;
}
