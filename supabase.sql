-- Tables of the site. Safe to run again: no content is lost.
create table if not exists public.content (key text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.products (
  id text primary key, position int not null, name text not null, category text not null,
  description text not null default '', specs text not null default '', price numeric check (price >= 0), image text not null default '');
create table if not exists public.quotes (
  id uuid primary key, date timestamptz not null default now(), name text not null,
  phone text not null default '', email text not null default '', message text not null default '', agency text not null default '', items jsonb not null default '[]');
create index if not exists quotes_date on public.quotes (date desc);

-- Row level security without any policy: the public key reads and writes nothing, only the server's secret key does.
alter table public.content enable row level security;
alter table public.products enable row level security;
alter table public.quotes enable row level security;
revoke all on public.content, public.products, public.quotes from anon, authenticated;
grant all on public.content, public.products, public.quotes to service_role;

create or replace function public.load_store() returns jsonb language sql stable set search_path = '' as $$
  select coalesce((select jsonb_object_agg(key, data) from public.content), '{}')
    || jsonb_build_object('products', coalesce((select jsonb_agg(to_jsonb(p) - 'position' order by p.position) from public.products p), '[]'));
$$;

-- One call, one transaction: the back office never leaves half a save behind.
create or replace function public.save_store(doc jsonb) returns void language plpgsql set search_path = '' as $$
begin
  insert into public.content (key, data) select e.key, e.value from jsonb_each(doc - 'products') e
    on conflict (key) do update set data = excluded.data, updated_at = now() where public.content.data is distinct from excluded.data;
  delete from public.products p where not exists (select 1 from jsonb_array_elements(doc -> 'products') e where e ->> 'id' = p.id);
  insert into public.products (id, position, name, category, description, specs, price, image)
    select e ->> 'id', n, e ->> 'name', e ->> 'category', e ->> 'description', e ->> 'specs', (e ->> 'price')::numeric, e ->> 'image'
    from jsonb_array_elements(doc -> 'products') with ordinality t(e, n)
    on conflict (id) do update set position = excluded.position, name = excluded.name, category = excluded.category,
      description = excluded.description, specs = excluded.specs, price = excluded.price, image = excluded.image;
end $$;
revoke execute on function public.load_store(), public.save_store(jsonb) from public, anon, authenticated;
grant execute on function public.load_store(), public.save_store(jsonb) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('uploads', 'uploads', true, 5000000, array['image/jpeg', 'image/png', 'image/webp']) on conflict (id) do nothing;

-- Attempt counters (login, requests, chatbot), shared by all server copies. Keys are hashed, no address is stored.
create table if not exists public.limits (key text primary key, n int not null, until timestamptz not null);
alter table public.limits enable row level security;
revoke all on public.limits from anon, authenticated;
grant all on public.limits to service_role;
create or replace function public.hit(k text, max_hits int, secs int) returns boolean language plpgsql set search_path = '' as $$
declare total int;
begin
  if random() < 0.02 then delete from public.limits where until < now(); end if;
  insert into public.limits as l (key, n, until) values (k, 1, now() + make_interval(secs => secs))
    on conflict (key) do update set n = case when l.until < now() then 1 else l.n + 1 end, until = case when l.until < now() then excluded.until else l.until end
    returning n into total;
  return total <= max_hits;
end $$;
revoke execute on function public.hit(text, int, int) from public, anon, authenticated;
grant execute on function public.hit(text, int, int) to service_role;

-- Follow-up of each request, for the dashboard. « demo » marks invented requests (see demo.js).
alter table public.quotes add column if not exists status text not null default 'nouvelle' check (status in ('nouvelle', 'devis', 'gagnee', 'perdue')),
  add column if not exists amount numeric check (amount >= 0), add column if not exists answered timestamptz, add column if not exists demo boolean not null default false;
alter table public.quotes drop column if exists done; -- replaced by status
