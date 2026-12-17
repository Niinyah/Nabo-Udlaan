-- Naboudlån: initial schema
-- Profiles, items, loan requests (with handover tracking) and photo storage.

-------------------------------------------------------------------------------
-- Profiles
-------------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  street text not null default '' check (char_length(street) <= 80),
  avatar_color text not null default '#16A34A',
  created_at timestamptz not null default now()
);

-- Create a profile automatically when someone signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, street, avatar_color)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'street', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_color', '#16A34A')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-------------------------------------------------------------------------------
-- Items
-------------------------------------------------------------------------------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 60),
  description text not null default '' check (char_length(description) <= 1000),
  category text not null check (category in ('vaerktoej', 'have', 'friluft', 'transport', 'hjem', 'fest')),
  image_url text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null default now()
);

create index items_owner_idx on public.items (owner_id);
create index items_location_idx on public.items (latitude, longitude);

-------------------------------------------------------------------------------
-- Loan requests
--
--   pending ──► approved ──► handed_out ──► returned
--      │            │
--      ├► declined  ├► declined   (owner calls it off)
--      └► cancelled └► cancelled  (borrower calls it off)
--
-- The owner approves/declines, marks the item handed out and marks it returned.
-- The borrower can cancel while the request is pending or approved.
-------------------------------------------------------------------------------
create type public.request_status as enum ('pending', 'approved', 'declined', 'cancelled', 'handed_out', 'returned');

create table public.loan_requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  borrower_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  message text check (char_length(message) <= 500),
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  handed_out_at timestamptz,
  returned_at timestamptz,
  constraint loan_requests_dates check (end_date >= start_date)
);

create index loan_requests_item_idx on public.loan_requests (item_id);
create index loan_requests_owner_idx on public.loan_requests (owner_id);
create index loan_requests_borrower_idx on public.loan_requests (borrower_id);

create function public.loan_requests_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  select owner_id into v_owner from public.items where id = new.item_id;
  if v_owner is null then
    raise exception 'Tingen findes ikke';
  end if;
  new.owner_id := v_owner;

  -- Requests made through the API: the caller is always the borrower and starts as pending.
  if auth.uid() is not null then
    new.borrower_id := auth.uid();
    new.status := 'pending';
    new.handed_out_at := null;
    new.returned_at := null;
    if new.start_date < current_date then
      raise exception 'Startdatoen kan ikke ligge i fortiden';
    end if;
  end if;

  if new.borrower_id = new.owner_id then
    raise exception 'Du kan ikke låne din egen ting';
  end if;
  return new;
end;
$$;

create trigger loan_requests_before_insert
  before insert on public.loan_requests
  for each row execute function public.loan_requests_before_insert();

create function public.loan_requests_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_is_owner boolean := v_uid = old.owner_id;
  v_is_borrower boolean := v_uid = old.borrower_id;
  v_ok boolean := false;
begin
  -- Service role (seed scripts, admin) may do anything.
  if v_uid is null then
    new.updated_at := now();
    return new;
  end if;

  -- Only the status may change through the API.
  if new.item_id <> old.item_id or new.borrower_id <> old.borrower_id or new.owner_id <> old.owner_id
     or new.start_date <> old.start_date or new.end_date <> old.end_date
     or new.message is distinct from old.message or new.created_at <> old.created_at then
    raise exception 'Kun status kan ændres på en anmodning';
  end if;

  if new.status = old.status then
    return new;
  end if;

  v_ok := case
    when v_is_owner and old.status = 'pending' and new.status in ('approved', 'declined') then true
    when v_is_owner and old.status = 'approved' and new.status in ('handed_out', 'declined') then true
    when v_is_owner and old.status = 'handed_out' and new.status = 'returned' then true
    when v_is_borrower and old.status in ('pending', 'approved') and new.status = 'cancelled' then true
    else false
  end;

  if not v_ok then
    raise exception 'Ugyldigt statusskift: % → %', old.status, new.status;
  end if;

  -- The server sets the timestamps, never the app.
  new.updated_at := now();
  new.handed_out_at := case when new.status = 'handed_out' then now() else old.handed_out_at end;
  new.returned_at := case when new.status = 'returned' then now() else old.returned_at end;
  return new;
end;
$$;

create trigger loan_requests_before_update
  before update on public.loan_requests
  for each row execute function public.loan_requests_before_update();

-------------------------------------------------------------------------------
-- Row level security
-------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.loan_requests enable row level security;

create policy "Profiles are visible to signed-in users"
  on public.profiles for select to authenticated using (true);

create policy "Items are visible to signed-in users"
  on public.items for select to authenticated using (true);
create policy "Users add their own items"
  on public.items for insert to authenticated with check (owner_id = (select auth.uid()));

create policy "Parties see their loan requests"
  on public.loan_requests for select to authenticated
  using ((select auth.uid()) in (borrower_id, owner_id));
create policy "Borrowers create requests"
  on public.loan_requests for insert to authenticated
  with check (borrower_id = (select auth.uid()));
create policy "Parties update their loan requests"
  on public.loan_requests for update to authenticated
  using ((select auth.uid()) in (borrower_id, owner_id))
  with check ((select auth.uid()) in (borrower_id, owner_id));

revoke all on public.profiles, public.items, public.loan_requests from anon;
grant select on public.profiles to authenticated;
grant select, insert on public.items to authenticated;
grant select, insert, update on public.loan_requests to authenticated;

-------------------------------------------------------------------------------
-- Storage: item photos (public read, owners write into their own folder)
-------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', true, 5242880, array['image/jpeg', 'image/png', 'image/heic', 'image/webp'])
on conflict (id) do nothing;

create policy "Users upload item images to their folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'item-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
