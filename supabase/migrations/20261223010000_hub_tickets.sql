begin;
create schema if not exists tectix_private;
revoke all on schema tectix_private from public, anon, authenticated;
create table if not exists tectix_private.tickets(
 code uuid primary key default gen_random_uuid(),
 actor uuid not null references auth.users(id) on delete cascade,
 session_id uuid not null references auth.sessions(id) on delete cascade,
 project text not null,
 expires timestamptz not null default now() + interval '45 seconds'
);
alter table tectix_private.tickets enable row level security;
revoke all on tectix_private.tickets from public, anon, authenticated;
create or replace function public.issue_project_ticket(project_key text)
returns uuid language plpgsql security definer set search_path='' as $$
declare ticket uuid;
begin
 if auth.uid() is distinct from 'a391c4a4-95d9-4cc0-beef-02c1316cb516'::uuid
    or not public.is_admin() or project_key not in ('photobooth','mosaic','slingshot','entry')
    or not exists(select 1 from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=auth.uid()) then
   raise exception 'Access denied';
 end if;
 delete from tectix_private.tickets where expires<=now();
 insert into tectix_private.tickets(actor,session_id,project) values(auth.uid(),(auth.jwt()->>'session_id')::uuid,project_key) returning code into ticket;
 return ticket;
end $$;
revoke all on function public.issue_project_ticket(text) from public, anon;
grant execute on function public.issue_project_ticket(text) to authenticated;
create or replace function public.consume_project_ticket(project_key text,ticket uuid)
returns boolean language sql security definer set search_path='' as $$
 with spent as (
 delete from tectix_private.tickets t using public.user_roles r, auth.sessions s
 where t.code=ticket and t.project=project_key and t.expires>now() and t.actor=r.user_id and r.role='admin'
 and t.actor=s.user_id and t.session_id=s.id
 returning t.code)
 select exists(select 1 from spent)
$$;
revoke all on function public.consume_project_ticket(text,uuid) from public;
grant execute on function public.consume_project_ticket(text,uuid) to anon, authenticated;
commit;
select public.consume_project_ticket('entry',gen_random_uuid()) as invalid_ticket,has_function_privilege('anon','public.issue_project_ticket(text)','execute') as guest_issue;
