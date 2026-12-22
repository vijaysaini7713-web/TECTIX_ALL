// Loopback-only edition. Production uses Supabase.
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { seedServices, seedSite } from "./src/seed.ts";

const file = ".tectix/data.json";
const hash = (password, salt = randomUUID()) => {
  if (typeof password !== "string" || password.length < 8) throw Error("Use at least eight characters");
  return {salt, digest:scryptSync(password,salt,64).toString("hex")};
};
if (process.argv.includes("--init")) {
  mkdirSync(".tectix",{recursive:true});
  const email = process.argv[3].toLowerCase();
  const owner = {email, user_id:randomUUID(), ...hash(readFileSync(0,"utf8").trimEnd())};
  writeFileSync(file, JSON.stringify({owner, site:seedSite, services:seedServices, clients:[], rows:[], accounts:[]}),{flag:"wx",mode:0o600});
  process.exit(0);
}
if (!existsSync(file)) throw Error("Initialize the local account first. See README.");
let state = JSON.parse(readFileSync(file,"utf8"));
const sessions = new Map();
let failures = [];
const host = "127.0.0.1:4189";
function api(method, [a,b,c], token, res) {
  const {owner,accounts,clients,services,rows,site} = state;
  const session = sessions.get(token);
  const user = session?.until > Date.now() && [owner,...accounts].find(u=>u.user_id===session.id && u.salt===session.salt);
  const profile = u => u ? {email:u.email,role:u===owner?"admin":"client"} : null;
  if(method==="me") return profile(user);
  if(method==="signOut") {
    sessions.delete(token);
    res.setHeader("Set-Cookie","tectix=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0");
    return;
  }
  if(method==="signIn") {
    failures = failures.filter(t=>Date.now()-t<60000);
    if(failures.length>=10) throw Error("Try again in one minute");
    failures.push(Date.now());
    const u = [owner,...accounts].find(x=>x.email===a.trim().toLowerCase());
    const valid = timingSafeEqual(scryptSync(b,u?.salt || owner.salt,64),Buffer.from((u||owner).digest,"hex"));
    if(!valid || !u) throw Error("Wrong email or password");
    failures.pop();
    sessions.delete(token);
    const sid = randomUUID();
    sessions.set(sid,{id:u.user_id,salt:u.salt,until:Date.now()+28800000});
    res.setHeader("Set-Cookie","tectix="+sid+"; HttpOnly; SameSite=Strict; Path=/api; Max-Age=28800");
    return profile(u);
  }
  const sorted = [...services].sort((x,y)=>x.sort_order-y.sort_order);
  if(method==="site") return site;
  if(method==="buttons") return sorted.filter(s=>s.show_on_home).map(({key,name,live_url,phone_url})=>({key,name,live_url,phone_url}));
  const posts=state.posts??[];
  if(method==="posts") return posts.filter(p=>p.approved || (a && user===owner)).sort((x,y)=>Number(x.approved)-Number(y.approved)).slice(0,100);
  if(method==="submit"){
    if(typeof a!=="string" || typeof b!=="string" || !a.trim() || !b.trim() || a.length>50 || b.length>280) throw Error("Check name and message");
    save({...state,posts:[{id:randomUUID(),author:a,message:b,approved:false},...posts]});
    return;
  }
  if(!user) throw Error("Sign in first");
  const admin = user===owner;
  const visible = clients.filter(x=>admin || (x.id===user.client_id && x.is_active));
  const allowed = rows.filter(r=>admin || (r.enabled && visible.some(x=>x.id===r.client_id)));
  if(method==="clients") return visible;
  if(method==="clientServices") return allowed.filter(r=>!a || r.client_id===a);
  if(method==="services") return sorted.filter(s=>admin || allowed.some(r=>r.service_key===s.key));
  if(!admin) throw Error("Admin access required");
  if(method==="logins") return accounts.filter(x=>x.client_id===a).map(({user_id,email})=>({user_id,email}));
  const next = structuredClone(state);
  let result;
  switch(method) {
    case "moderate":
      if(b!==null && typeof b!=="boolean") throw Error("Invalid status");
      next.posts=b===null?posts.filter(p=>p.id!==a):posts.map(p=>p.id===a?{...p,approved:b}:p);
      break;
    case "saveSite": next.site={headline:a.headline}; break;
    case "saveService":
      for(const url of [a.live_url,a.phone_url,a.admin_url,a.base_url])
        if(url && !/^https?:\/\//i.test(url)) throw Error("Invalid URL");
      next.services=services.map(s=>s.key===a.key?a:s); break;
    case "saveClient":
      result={...a,id:a.id||randomUUID()};
      next.clients=[result,...clients.filter(x=>x.id!==result.id)]; break;
    case "deleteClient":
      next.clients=clients.filter(x=>x.id!==a);
      next.rows=rows.filter(x=>x.client_id!==a);
      next.accounts=accounts.filter(x=>x.client_id!==a); break;
    case "saveClientService":
      next.rows=[...rows.filter(x=>x.client_id!==a.client_id || x.service_key!==a.service_key),a]; break;
    case "createLogin": {
      const email=b.trim().toLowerCase();
      if(!clients.some(x=>x.id===a) || [owner,...accounts].some(x=>x.email===email)) throw Error("Check client or duplicate email");
      next.accounts.push({client_id:a,user_id:randomUUID(),email,...hash(c)}); break;
    }
    case "resetLogin": Object.assign(next.accounts.find(x=>x.user_id===a),hash(b)); break;
    case "removeLogin": next.accounts=accounts.filter(x=>x.user_id!==a); break;
    default: throw Error("Unknown action");
  }
  save(next);
  return result;
}
function save(next) {
  writeFileSync(file+".tmp",JSON.stringify(next),{mode:0o600});
  renameSync(file+".tmp",file);
  state=next;
}

createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Frame-Options","DENY");
  if(req.headers.host!==host) { res.writeHead(403).end(); return; }
  const path=req.url.split("?")[0];
  if(path.startsWith("/api/")){
    res.setHeader("Content-Type","application/json");
    try {
      if(req.method!=="POST" || req.headers.origin!=="http://"+host || req.headers["content-type"]!=="application/json") throw Error("Invalid request");
      let body="";
      req.setEncoding("utf8");
      for await(const chunk of req){body+=chunk; if(body.length>3000000) throw Error("Request too large");}
      const token=req.headers.cookie?.match(/(?:^|; )tectix=([^;]+)/)?.[1];
      res.end(JSON.stringify(api(path.slice(5),JSON.parse(body),token,res)??null));
    } catch(e){res.writeHead(400).end(JSON.stringify({error:e.message}));}
    return;
  }
  const asset=/^\/assets\/[\w-]+\.(js|css|png)$|^\/favicon\.svg$/.test(path)?path:"/index.html";
  try{
    const data=readFileSync("dist-desktop"+asset);
    res.setHeader("Content-Type",({js:"text/javascript",css:"text/css",png:"image/png",svg:"image/svg+xml",html:"text/html"})[asset.split(".").pop()]);
    res.end(data);
  }catch{res.writeHead(404).end();}
}).listen(4189,"127.0.0.1",()=>console.log("http://"+host+"/admin"));
