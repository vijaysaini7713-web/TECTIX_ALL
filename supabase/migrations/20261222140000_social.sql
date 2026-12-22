create table public.wall_posts (
  id uuid primary key default gen_random_uuid(),
  author text not null check (length(trim(author)) between 1 and 50),
  message text not null check (length(trim(message)) between 1 and 280),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.wall_posts enable row level security;
revoke all on public.wall_posts from anon, authenticated;
grant select, insert(author,message) on public.wall_posts to anon, authenticated;
grant update(approved), delete on public.wall_posts to authenticated;
create policy "Submit for review" on public.wall_posts for insert to anon, authenticated with check (not approved);
create policy "Public wall" on public.wall_posts for select to anon, authenticated using (approved);
create policy "Moderate" on public.wall_posts for all to authenticated using (public.is_admin()) with check (public.is_admin());
create index wall_recent on public.wall_posts (created_at desc);
