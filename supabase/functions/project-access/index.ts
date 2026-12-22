import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const headers = {
  "Access-Control-Allow-Origin": Deno.env.get("HUB_ORIGIN") ?? "",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Cache-Control":"no-store", "Content-Type":"application/json"
};
const reply = (body:object,status=200)=>new Response(JSON.stringify(body),{status,headers});
Deno.serve(async req=>{
  if(!headers["Access-Control-Allow-Origin"] || req.headers.get("origin")!==headers["Access-Control-Allow-Origin"]) return reply({},403);
  if(req.method==="OPTIONS") return new Response(null,{headers});
  if(req.method!=="POST") return reply({},405);
  try {
    const options={auth:{persistSession:false,autoRefreshToken:false}};
    const hub=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,options);
    const token=req.headers.get("authorization")?.replace(/^Bearer /i,"");
    if(!token) return reply({},401);
    const {data:{user}}=await hub.auth.getUser(token);
    if(!user || user.id!==Deno.env.get("HUB_OWNER_ID") || !user.email_confirmed_at) return reply({},403);
    const {data:role}=await hub.from("user_roles").select("role").eq("user_id",user.id).eq("role","admin").maybeSingle();
    if(!role) return reply({},403);
    const {project,origin}=await req.json();
    if(!["entry","photobooth","mosaic","slingshot"].includes(project)) return reply({},400);
    const config=JSON.parse(Deno.env.get("TECTIX_PROJECTS")??"{}")[project];
    if(!config || config.origin!==origin || !/^https:\/\//.test(origin) || new URL(origin).origin!==origin) return reply({},403);
    const child=createClient(config.url,config.serviceKey,options);
    const {data:{user:account}}=await child.auth.admin.getUserById(config.adminId);
    if(!account?.email || !account.email_confirmed_at || account.app_metadata.tectix_project!==project) return reply({},403);
    const {data,error}=await child.auth.admin.generateLink({type:"magiclink",email:account.email});
    if(error || data.user.id!==config.adminId) return reply({},403);
    return reply({code:data.properties.hashed_token});
  } catch {return reply({},503);}
});
