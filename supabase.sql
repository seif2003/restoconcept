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

-- The catalogue: a tree of sections (« rayons », parent = '' for the 24 departments) and its products.
create table if not exists public.sections (
  id text primary key, parent text not null default '', position int not null default 0, name text not null, path text not null unique,
  image text not null default '', items text not null default '', title text not null default '', text text not null default '');
create index if not exists sections_parent on public.sections (parent, position);
alter table public.sections enable row level security;
revoke all on public.sections from anon, authenticated;
grant all on public.sections to service_role;

alter table public.products add column if not exists path text not null default '', add column if not exists ref text not null default '', add column if not exists brand text not null default '',
  add column if not exists origin text not null default '', add column if not exists availability text not null default '', add column if not exists public_price numeric, add column if not exists starts boolean not null default false,
  add column if not exists images jsonb not null default '[]', add column if not exists attrs jsonb not null default '{}', add column if not exists options jsonb not null default '[]', add column if not exists docs jsonb not null default '[]',
  add column if not exists cats text[] not null default '{}', add column if not exists search text not null default '';
alter table public.products alter column position set default 0;
create index if not exists products_cats on public.products using gin (cats);
create index if not exists products_path on public.products (path);

-- Site content only: sections and products are read and written one by one.
create or replace function public.load_site() returns jsonb language sql stable set search_path = '' as $$
  select coalesce((select jsonb_object_agg(key, data) from public.content where key not in ('categories')), '{}'); $$;
create or replace function public.save_site(doc jsonb) returns void language plpgsql set search_path = '' as $$
begin
  insert into public.content (key, data) select e.key, e.value from jsonb_each(doc - 'products' - 'categories' - 'quotes') e
    on conflict (key) do update set data = excluded.data, updated_at = now() where public.content.data is distinct from excluded.data;
end $$;

create or replace function public.all_sections() returns jsonb language sql stable set search_path = '' as $$
  with n as (select c id, count(*) n from public.products, unnest(cats) c group by c)
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'parent', s.parent, 'name', s.name, 'path', s.path, 'image', s.image, 'items', s.items, 'hasText', s.text <> '', 'n', coalesce(n.n, 0)) order by s.position, s.name), '[]')
  from public.sections s left join n using (id); $$;

-- One page of products, with the brands and features that can narrow it down. What a card shows, not the whole product.
create or replace function public.find_products(f jsonb) returns jsonb language sql stable set search_path = '' as $$
  with base as materialized (
    select id, path, name, ref, brand, price, public_price, starts, image, category, cats[1] dept, attrs, options <> '[]' opts, search from public.products p
    where (f ->> 'cat' is null or p.cats @> array[f ->> 'cat']) and (f -> 'ids' is null or p.id in (select jsonb_array_elements_text(f -> 'ids')))
      and not exists (select 1 from jsonb_array_elements_text(coalesce(f -> 'words', '[]')) w where strpos(p.search, w) = 0)
      and (f ->> 'max' is null or p.price <= (f ->> 'max')::numeric)
      and case f ->> 'missing' when 'photo' then image = '' when 'texte' then description = '' when 'prix' then price is null else true end),
  hits as materialized (select * from base where (f ->> 'brand' is null or brand = f ->> 'brand') and attrs @> coalesce(f -> 'attrs', '{}')),
  ranked as (select *, row_number() over (order by
      case when f ->> 'sort' = 'mots' then strpos(search, f -> 'words' ->> 0) end, case when f ->> 'sort' = 'mots' then price end desc nulls last,
      case when f ->> 'sort' = 'promo' then case when public_price > price and image <> '' then 1 - price / public_price end end desc nulls last,
      case when f ->> 'sort' = 'cher' then price end desc nulls last, case when f ->> 'sort' = 'nom' then name end, price nulls last, id) rank from hits),
  facets as (select a.key, a.value, count(*) n from hits, jsonb_each_text(attrs) a where f ->> 'facets' is not null and length(a.value) < 60 group by 1, 2)
  select jsonb_build_object('total', (select count(*) from hits),
    'items', coalesce((select jsonb_agg(to_jsonb(r) - 'attrs' - 'search' - 'rank' order by r.rank) from ranked r
      where r.rank > (coalesce((f ->> 'page')::int, 1) - 1) * coalesce((f ->> 'size')::int, 24) and r.rank <= coalesce((f ->> 'page')::int, 1) * coalesce((f ->> 'size')::int, 24)), '[]'),
    'brands', case when f ->> 'facets' is null then '[]' else coalesce((select jsonb_agg(jsonb_build_array(brand, n) order by brand) from (select brand, count(*) n from base where brand <> '' group by brand) b), '[]') end,
    'attrs', coalesce((select jsonb_agg(jsonb_build_object('name', key, 'values', v) order by total desc, key) from
      (select key, sum(n) total, jsonb_agg(jsonb_build_array(value, n) order by value) v from facets group by key having count(*) between 2 and 25 order by total desc limit 6) g), '[]')); $$;

create or replace function public.catalogue_counts() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('products', count(*), 'noPhoto', count(*) filter (where image = ''), 'noText', count(*) filter (where description = ''), 'noPrice', count(*) filter (where price is null)) from public.products; $$;
create or replace function public.all_paths() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(case when path <> '' then path else '/produit/' || id end order by id), '[]') from public.products; $$;
create or replace function public.order_sections(ids text[]) returns void language sql set search_path = '' as $$
  update public.sections s set position = o.n from unnest(ids) with ordinality o(id, n) where s.id = o.id; $$;
revoke execute on function public.all_sections(), public.find_products(jsonb), public.catalogue_counts(), public.all_paths(), public.order_sections(text[]), public.load_site(), public.save_site(jsonb) from public, anon, authenticated;
grant execute on function public.all_sections(), public.find_products(jsonb), public.catalogue_counts(), public.all_paths(), public.order_sections(text[]), public.load_site(), public.save_site(jsonb) to service_role;
