import assert from "node:assert/strict";
const origin="http://127.0.0.1:4189";
const cookie={};
async function call(actor,method,...args){
  const res=await fetch(origin+"/api/"+method,{method:"POST",headers:{origin,"content-type":"application/json",cookie:cookie[actor]||""},body:JSON.stringify(args)});
  if(res.headers.has("set-cookie")) cookie[actor]=res.headers.get("set-cookie").split(";")[0];
  const value=await res.json();
  if(!res.ok) throw Error(value.error);
  return value;
}
const owner=(...args)=>call("owner",...args);
const client=(...args)=>call("client",...args);
assert.equal(await owner("me"),null);
await assert.rejects(owner("services"),/Sign in/);
assert.ok((await owner("buttons")).every(s=>!("admin_url" in s)));
const email=process.argv[2];
await assert.rejects(owner("signIn",email,"wrong"),/Wrong/);
process.stdin.setRawMode(true);
const password=await new Promise(resolve=>process.stdin.once("data",d=>resolve(d.toString())));
process.stdin.pause();
assert.equal((await owner("signIn",email,password)).role,"admin");
const projects=await owner("services");
assert.equal(projects.length,5);
const {id}=await owner("saveClient",{name:"Test",is_active:true});
try {
  const address=id+"@example.com", secret=crypto.randomUUID();
  await owner("createLogin",id,address,secret);
  await owner("saveClientService",{client_id:id,service_key:projects[0].key,enabled:true});
  assert.equal((await client("signIn",address,secret)).role,"client");
  assert.equal((await client("services")).length,1);
  await assert.rejects(client("saveSite",{}),/Admin access/);
  await client("submit",id,"Test message");
  const post=(await owner("posts",true)).find(p=>p.author===id);
  assert.ok(post && !post.approved);
  assert.ok(!(await client("posts",true)).some(p=>p.id===post.id));
  await assert.rejects(client("moderate",post.id,true),/Admin access/);
  await owner("moderate",post.id,true);
  assert.ok((await client("posts",false)).some(p=>p.id===post.id));
  await owner("moderate",post.id,null);
  await client("signOut");
  assert.equal(await client("me"),null);
} finally {await owner("deleteClient",id);await owner("signOut");}
assert.equal(await owner("me"),null);
console.log("PASS login, public links, five projects, client isolation, logout");
