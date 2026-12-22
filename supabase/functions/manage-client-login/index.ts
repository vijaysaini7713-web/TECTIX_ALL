// Creates, resets and removes client logins. Only master admins can call it.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
// Expected problems return 200 with an "error" text so the page can show it.
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: caller } = await db.auth.getUser(token);
    if (!caller?.user) return json({ error: "Please sign in again" }, 401);
    const { data: role } = await db.from("user_roles").select("role").eq("user_id", caller.user.id).eq("role", "admin").maybeSingle();
    if (!role) return json({ error: "Only master admins can do this" }, 403);

    const { action, clientId, userId, email, password } = await req.json();

    if (action === "create") {
      if (!clientId || !email || String(password || "").length < 8) return json({ error: "Enter an email and a password of at least 8 characters" });
      const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) return json({ error: error.message });
      const { error: roleError } = await db.from("user_roles").insert({ user_id: data.user.id, role: "client", client_id: clientId, email });
      if (roleError) {
        await db.auth.admin.deleteUser(data.user.id);
        return json({ error: roleError.message });
      }
      return json({ ok: true });
    }

    // Reset and remove only ever touch client logins, never another admin
    const { data: target } = await db.from("user_roles").select("user_id").eq("user_id", userId ?? "").eq("role", "client").maybeSingle();
    if (!target) return json({ error: "Login not found" });
    if (action === "reset") {
      if (String(password || "").length < 8) return json({ error: "Use at least 8 characters" });
      const { error } = await db.auth.admin.updateUserById(target.user_id, { password });
      return error ? json({ error: error.message }) : json({ ok: true });
    }
    if (action === "remove") {
      const { error } = await db.auth.admin.deleteUser(target.user_id);
      return error ? json({ error: error.message }) : json({ ok: true });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
