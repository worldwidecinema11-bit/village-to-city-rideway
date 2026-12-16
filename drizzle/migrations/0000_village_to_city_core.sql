
create type public.app_role as enum ('admin', 'user');
create type public.vehicle_type as enum ('bike', 'mini', 'sedan', 'suv');
create type public.service_mode as enum ('village_local', 'village_to_city', 'city_metro');
create type public.driver_status as enum ('pending', 'approved', 'rejected');
create type public.ride_status as enum ('requested', 'accepted', 'in_progress', 'completed', 'cancelled');
create type public.doc_type as enum ('government_id', 'driving_license', 'vehicle_rc', 'insurance', 'selfie');

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  currency text not null default 'INR' check (currency in ('INR','USD','EUR','GBP')),
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Users read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Users update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------- roles ----------
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- emails that become admin when they sign up (not reachable from the app)
create table public.admin_emails (email text primary key);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), 100))
  on conflict (id) do nothing;
  if exists (select 1 from public.admin_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- settings & pricing ----------
create table public.app_settings (
  id boolean primary key default true check (id),
  commission_percent numeric(5,2) not null default 15 check (commission_percent >= 0 and commission_percent <= 50),
  rates jsonb not null default '{"INR":1,"USD":0.012,"EUR":0.011,"GBP":0.0094}'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.app_settings to anon, authenticated;
grant update on public.app_settings to authenticated;
grant all on public.app_settings to service_role;
alter table public.app_settings enable row level security;
create policy "Anyone reads settings (anon)" on public.app_settings for select to anon using (true);
create policy "Anyone reads settings" on public.app_settings for select to authenticated using (true);
create policy "Admins update settings" on public.app_settings for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
insert into public.app_settings (id) values (true);

create table public.vehicle_pricing (
  vehicle_type public.vehicle_type primary key,
  base_fare numeric(10,2) not null check (base_fare >= 0),
  per_km numeric(10,2) not null check (per_km > 0),
  min_fare numeric(10,2) not null check (min_fare >= 0),
  updated_at timestamptz not null default now()
);
grant select on public.vehicle_pricing to anon, authenticated;
grant update on public.vehicle_pricing to authenticated;
grant all on public.vehicle_pricing to service_role;
alter table public.vehicle_pricing enable row level security;
create policy "Anyone reads pricing (anon)" on public.vehicle_pricing for select to anon using (true);
create policy "Anyone reads pricing" on public.vehicle_pricing for select to authenticated using (true);
create policy "Admins update pricing" on public.vehicle_pricing for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
insert into public.vehicle_pricing (vehicle_type, base_fare, per_km, min_fare) values
  ('bike', 15, 6, 25), ('mini', 30, 11, 60), ('sedan', 45, 14, 90), ('suv', 60, 18, 120);

-- ---------- drivers ----------
create table public.drivers (
  user_id uuid primary key,
  full_name text not null,
  phone text not null,
  vehicle_type public.vehicle_type not null,
  vehicle_plate text not null,
  vehicle_model text not null default '',
  area_kind text not null check (area_kind in ('village','city')),
  base_address text not null,
  base_lat double precision not null,
  base_lng double precision not null,
  status public.driver_status not null default 'pending',
  is_online boolean not null default false,
  wallet_balance numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index drivers_status_idx on public.drivers (status, created_at desc);
grant select on public.drivers to authenticated;
grant all on public.drivers to service_role;
alter table public.drivers enable row level security;
create policy "Driver or admin reads driver" on public.drivers for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.driver_documents (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null,
  doc_type public.doc_type not null,
  file_path text not null,
  created_at timestamptz not null default now(),
  unique (driver_id, doc_type)
);
grant select, insert, update on public.driver_documents to authenticated;
grant all on public.driver_documents to service_role;
alter table public.driver_documents enable row level security;
create policy "Driver or admin reads documents" on public.driver_documents for select to authenticated
  using (driver_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Driver adds own documents" on public.driver_documents for insert to authenticated
  with check (driver_id = (select auth.uid()) and file_path like (select auth.uid())::text || '/%');
create policy "Driver replaces own documents" on public.driver_documents for update to authenticated
  using (driver_id = (select auth.uid()))
  with check (driver_id = (select auth.uid()) and file_path like (select auth.uid())::text || '/%');

-- ---------- rides ----------
create table public.rides (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null,
  customer_name text not null default '',
  driver_id uuid,
  service_mode public.service_mode not null,
  vehicle_type public.vehicle_type not null,
  pickup_address text not null,
  pickup_lat double precision not null,
  pickup_lng double precision not null,
  drop_address text not null,
  drop_lat double precision not null,
  drop_lng double precision not null,
  distance_km numeric(8,2) not null,
  fare_base numeric(12,2) not null,
  currency text not null default 'INR' check (currency in ('INR','USD','EUR','GBP')),
  fare_display numeric(12,2) not null,
  commission_percent numeric(5,2),
  commission_amount numeric(12,2),
  driver_earnings numeric(12,2),
  status public.ride_status not null default 'requested',
  share_token uuid not null default gen_random_uuid() unique,
  driver_lat double precision,
  driver_lng double precision,
  driver_loc_at timestamptz,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz
);
create index rides_customer_idx on public.rides (customer_id, created_at desc);
create index rides_driver_idx on public.rides (driver_id, created_at desc);
create index rides_status_idx on public.rides (status, vehicle_type);
create index rides_completed_idx on public.rides (completed_at) where status = 'completed';
grant select on public.rides to authenticated;
grant all on public.rides to service_role;
alter table public.rides enable row level security;
create policy "Ride parties and admin read rides" on public.rides for select to authenticated
  using (customer_id = (select auth.uid()) or driver_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.ride_otps (
  ride_id uuid primary key references public.rides(id) on delete cascade,
  customer_id uuid not null,
  otp text not null,
  attempts int not null default 0
);
create index ride_otps_customer_idx on public.ride_otps (customer_id);
grant select on public.ride_otps to authenticated;
grant all on public.ride_otps to service_role;
alter table public.ride_otps enable row level security;
create policy "Customer reads own ride code" on public.ride_otps for select to authenticated
  using (customer_id = (select auth.uid()));

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null,
  amount numeric(12,2) not null,
  kind text not null check (kind in ('recharge','commission')),
  ride_id uuid references public.rides(id) on delete set null,
  note text not null default '',
  balance_after numeric(12,2) not null,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index wallet_tx_driver_idx on public.wallet_transactions (driver_id, created_at desc);
create index wallet_tx_ride_idx on public.wallet_transactions (ride_id);
grant select on public.wallet_transactions to authenticated;
grant all on public.wallet_transactions to service_role;
alter table public.wallet_transactions enable row level security;
create policy "Driver or admin reads wallet history" on public.wallet_transactions for select to authenticated
  using (driver_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.sos_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  ride_id uuid references public.rides(id) on delete set null,
  raised_by text not null check (raised_by in ('customer','driver')),
  lat double precision,
  lng double precision,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index sos_user_idx on public.sos_alerts (user_id, created_at desc);
create index sos_ride_idx on public.sos_alerts (ride_id);
create index sos_open_idx on public.sos_alerts (resolved, created_at desc);
grant select, update on public.sos_alerts to authenticated;
grant all on public.sos_alerts to service_role;
alter table public.sos_alerts enable row level security;
create policy "Owner or admin reads sos" on public.sos_alerts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins resolve sos" on public.sos_alerts for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));

-- ---------- helpers ----------
create or replace function public.haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable set search_path = public as $$
  select 6371 * 2 * asin(least(1, sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2))))
$$;

-- ---------- driver functions ----------
create or replace function public.register_driver(
  _full_name text, _phone text, _vehicle_type public.vehicle_type, _vehicle_plate text, _vehicle_model text,
  _area_kind text, _base_address text, _base_lat double precision, _base_lng double precision)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _existing public.drivers;
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
  if length(trim(_full_name)) < 2 or length(_full_name) > 100 then raise exception 'Enter your full name'; end if;
  if _phone !~ '^\+?[0-9 \-]{6,20}$' then raise exception 'Enter a valid phone number'; end if;
  if length(trim(_vehicle_plate)) < 3 or length(_vehicle_plate) > 20 then raise exception 'Enter a valid vehicle plate'; end if;
  if length(coalesce(_vehicle_model,'')) > 60 then raise exception 'Vehicle model is too long'; end if;
  if _area_kind not in ('village','city') then raise exception 'Choose village or city'; end if;
  if length(trim(_base_address)) < 2 or length(_base_address) > 300 then raise exception 'Choose your base location'; end if;
  if _base_lat is null or _base_lng is null or abs(_base_lat) > 90 or abs(_base_lng) > 180 then raise exception 'Choose your base location from the list'; end if;

  select * into _existing from public.drivers where user_id = _uid;
  if found then
    update public.drivers set
      full_name = trim(_full_name), phone = trim(_phone), vehicle_type = _vehicle_type,
      vehicle_plate = upper(trim(_vehicle_plate)), vehicle_model = trim(coalesce(_vehicle_model,'')),
      area_kind = _area_kind, base_address = trim(_base_address), base_lat = _base_lat, base_lng = _base_lng,
      status = 'pending', is_online = false, reviewed_at = null
    where user_id = _uid;
  else
    insert into public.drivers (user_id, full_name, phone, vehicle_type, vehicle_plate, vehicle_model, area_kind, base_address, base_lat, base_lng)
    values (_uid, trim(_full_name), trim(_phone), _vehicle_type, upper(trim(_vehicle_plate)), trim(coalesce(_vehicle_model,'')), _area_kind, trim(_base_address), _base_lat, _base_lng);
  end if;
end $$;

create or replace function public.set_driver_online(_online boolean)
returns void language plpgsql security definer set search_path = public as $$
declare _d public.drivers;
begin
  select * into _d from public.drivers where user_id = auth.uid();
  if not found then raise exception 'Sign up as a driver first'; end if;
  if _online then
    if _d.status <> 'approved' then raise exception 'Your documents are not approved yet'; end if;
    if _d.wallet_balance <= 0 then raise exception 'Your wallet is empty. Recharge it to go online'; end if;
  end if;
  update public.drivers set is_online = _online where user_id = _d.user_id;
end $$;

-- ---------- ride functions ----------
create or replace function public.request_ride(
  _mode public.service_mode, _vehicle public.vehicle_type,
  _pickup_address text, _pickup_lat double precision, _pickup_lng double precision,
  _drop_address text, _drop_lat double precision, _drop_lng double precision,
  _distance_km double precision, _currency text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid(); _hav double precision; _dist numeric; _p public.vehicle_pricing;
  _fare numeric; _rate numeric; _ride uuid; _name text;
begin
  if _uid is null then raise exception 'Please sign in to book a ride'; end if;
  if _currency not in ('INR','USD','EUR','GBP') then raise exception 'Unsupported currency'; end if;
  if length(trim(coalesce(_pickup_address,''))) < 2 or length(_pickup_address) > 300
     or length(trim(coalesce(_drop_address,''))) < 2 or length(_drop_address) > 300 then
    raise exception 'Choose pickup and drop locations';
  end if;
  if _pickup_lat is null or _pickup_lng is null or _drop_lat is null or _drop_lng is null
     or abs(_pickup_lat) > 90 or abs(_drop_lat) > 90 or abs(_pickup_lng) > 180 or abs(_drop_lng) > 180 then
    raise exception 'Choose pickup and drop locations from the list';
  end if;
  if exists (select 1 from public.rides where customer_id = _uid and status in ('requested','accepted','in_progress')) then
    raise exception 'You already have a ride in progress';
  end if;

  _hav := public.haversine_km(_pickup_lat, _pickup_lng, _drop_lat, _drop_lng);
  if _hav < 0.1 then raise exception 'Pickup and drop are the same place'; end if;
  if _hav > 1500 then raise exception 'That trip is too long to book'; end if;
  if _distance_km is null or _distance_km < _hav or _distance_km > _hav * 3 + 2 then
    _dist := round((_hav * 1.3)::numeric, 2);
  else
    _dist := round(_distance_km::numeric, 2);
  end if;

  select * into _p from public.vehicle_pricing where vehicle_type = _vehicle;
  _fare := round(greatest(_p.min_fare, _p.base_fare + _p.per_km * _dist));
  select coalesce((rates->>_currency)::numeric, 1) into _rate from public.app_settings;
  select full_name into _name from public.profiles where id = _uid;

  insert into public.rides (customer_id, customer_name, service_mode, vehicle_type, pickup_address, pickup_lat, pickup_lng,
    drop_address, drop_lat, drop_lng, distance_km, fare_base, currency, fare_display)
  values (_uid, coalesce(_name,''), _mode, _vehicle, trim(_pickup_address), _pickup_lat, _pickup_lng,
    trim(_drop_address), _drop_lat, _drop_lng, _dist, _fare, _currency, round(_fare * _rate, 2))
  returning id into _ride;

  insert into public.ride_otps (ride_id, customer_id, otp)
  values (_ride, _uid, lpad(floor(random() * 10000)::int::text, 4, '0'));
  return _ride;
end $$;

create or replace function public.cancel_ride(_ride uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _r public.rides;
begin
  select * into _r from public.rides where id = _ride for update;
  if not found then raise exception 'Ride not found'; end if;
  if _r.customer_id = _uid then
    if _r.status not in ('requested','accepted') then raise exception 'This ride can no longer be cancelled'; end if;
    update public.rides set status = 'cancelled' where id = _ride;
  elsif _r.driver_id = _uid then
    if _r.status <> 'accepted' then raise exception 'This ride can no longer be released'; end if;
    update public.rides set status = 'requested', driver_id = null, accepted_at = null,
      driver_lat = null, driver_lng = null, driver_loc_at = null where id = _ride;
  else
    raise exception 'Ride not found';
  end if;
end $$;

create or replace function public.list_open_requests()
returns table (id uuid, service_mode public.service_mode, pickup_address text, drop_address text,
  distance_km numeric, fare_base numeric, pickup_distance_km numeric, commission_estimate numeric, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare _d public.drivers; _pct numeric;
begin
  select * into _d from public.drivers d where d.user_id = auth.uid();
  if not found or _d.status <> 'approved' or not _d.is_online then return; end if;
  select commission_percent into _pct from public.app_settings;
  return query
    select r.id, r.service_mode, r.pickup_address, r.drop_address, r.distance_km, r.fare_base,
      round(public.haversine_km(_d.base_lat, _d.base_lng, r.pickup_lat, r.pickup_lng)::numeric, 1),
      round(r.fare_base * _pct / 100, 2), r.created_at
    from public.rides r
    where r.status = 'requested' and r.vehicle_type = _d.vehicle_type and r.customer_id <> _d.user_id
      and public.haversine_km(_d.base_lat, _d.base_lng, r.pickup_lat, r.pickup_lng) <= 60
    order by r.created_at desc
    limit 30;
end $$;

create or replace function public.accept_ride(_ride uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _d public.drivers; _r public.rides; _pct numeric;
begin
  select * into _d from public.drivers where user_id = auth.uid() for update;
  if not found or _d.status <> 'approved' then raise exception 'Your driver account is not approved yet'; end if;
  if not _d.is_online then raise exception 'Go online to accept rides'; end if;
  if exists (select 1 from public.rides where driver_id = _d.user_id and status in ('accepted','in_progress')) then
    raise exception 'Finish your current ride first';
  end if;
  select * into _r from public.rides where id = _ride for update;
  if not found or _r.status <> 'requested' then raise exception 'This ride was already taken'; end if;
  if _r.customer_id = _d.user_id then raise exception 'You cannot accept your own ride'; end if;
  if _r.vehicle_type <> _d.vehicle_type then raise exception 'This ride needs a different vehicle'; end if;
  select commission_percent into _pct from public.app_settings;
  if _d.wallet_balance < round(_r.fare_base * _pct / 100, 2) then
    raise exception 'Wallet balance is too low for this ride. Please recharge';
  end if;
  update public.rides set driver_id = _d.user_id, status = 'accepted', accepted_at = now() where id = _ride;
end $$;

create or replace function public.start_ride(_ride uuid, _otp text)
returns void language plpgsql security definer set search_path = public as $$
declare _r public.rides; _o public.ride_otps;
begin
  select * into _r from public.rides where id = _ride and driver_id = auth.uid() for update;
  if not found or _r.status <> 'accepted' then raise exception 'Ride not found'; end if;
  select * into _o from public.ride_otps where ride_id = _ride for update;
  if _o.attempts >= 5 then raise exception 'Too many wrong codes. Ask the customer to cancel and rebook'; end if;
  if _o.otp <> _otp then
    update public.ride_otps set attempts = attempts + 1 where ride_id = _ride;
    return;
  end if;
  update public.rides set status = 'in_progress', started_at = now() where id = _ride;
end $$;

create or replace function public.complete_ride(_ride uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _r public.rides; _pct numeric; _commission numeric; _balance numeric;
begin
  select * into _r from public.rides where id = _ride and driver_id = auth.uid() for update;
  if not found or _r.status <> 'in_progress' then raise exception 'Ride not found'; end if;
  select commission_percent into _pct from public.app_settings;
  _commission := round(_r.fare_base * _pct / 100, 2);
  update public.drivers set wallet_balance = wallet_balance - _commission where user_id = _r.driver_id
    returning wallet_balance into _balance;
  update public.rides set status = 'completed', completed_at = now(), commission_percent = _pct,
    commission_amount = _commission, driver_earnings = _r.fare_base - _commission where id = _ride;
  insert into public.wallet_transactions (driver_id, amount, kind, ride_id, note, balance_after)
  values (_r.driver_id, -_commission, 'commission', _ride, _pct::text || '% commission on completed ride', _balance);
  if _balance <= 0 then update public.drivers set is_online = false where user_id = _r.driver_id; end if;
end $$;

create or replace function public.update_ride_location(_ride uuid, _lat double precision, _lng double precision)
returns void language plpgsql security definer set search_path = public as $$
begin
  if _lat is null or _lng is null or abs(_lat) > 90 or abs(_lng) > 180 then return; end if;
  update public.rides set driver_lat = _lat, driver_lng = _lng, driver_loc_at = now()
  where id = _ride and driver_id = auth.uid() and status in ('accepted','in_progress');
end $$;

create or replace function public.get_ride_driver(_ride uuid)
returns table (full_name text, phone text, vehicle_type public.vehicle_type, vehicle_plate text, vehicle_model text, selfie_path text)
language sql stable security definer set search_path = public as $$
  select d.full_name, d.phone, d.vehicle_type, d.vehicle_plate, d.vehicle_model,
    (select file_path from public.driver_documents dd where dd.driver_id = d.user_id and dd.doc_type = 'selfie')
  from public.rides r join public.drivers d on d.user_id = r.driver_id
  where r.id = _ride and r.status in ('accepted','in_progress','completed')
    and (r.customer_id = auth.uid() or public.has_role(auth.uid(), 'admin'))
$$;

create or replace function public.get_shared_trip(_token uuid)
returns table (status public.ride_status, service_mode public.service_mode, vehicle_type public.vehicle_type,
  pickup_address text, pickup_lat double precision, pickup_lng double precision,
  drop_address text, drop_lat double precision, drop_lng double precision,
  driver_name text, vehicle_plate text, vehicle_model text,
  driver_lat double precision, driver_lng double precision, driver_loc_at timestamptz, started_at timestamptz, completed_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.status, r.service_mode, r.vehicle_type, r.pickup_address, r.pickup_lat, r.pickup_lng,
    r.drop_address, r.drop_lat, r.drop_lng, split_part(d.full_name, ' ', 1), d.vehicle_plate, d.vehicle_model,
    r.driver_lat, r.driver_lng, r.driver_loc_at, r.started_at, r.completed_at
  from public.rides r left join public.drivers d on d.user_id = r.driver_id
  where r.share_token = _token
    and (r.status in ('requested','accepted','in_progress')
         or (r.status = 'completed' and r.completed_at > now() - interval '2 hours'))
$$;

create or replace function public.raise_sos(_ride uuid, _lat double precision, _lng double precision)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _r public.rides; _by text := 'customer'; _ride_id uuid := null;
begin
  if _uid is null then raise exception 'Please sign in first'; end if;
  if _ride is not null then
    select * into _r from public.rides where id = _ride and (customer_id = _uid or driver_id = _uid);
    if found then
      _ride_id := _r.id;
      if _r.driver_id = _uid then _by := 'driver'; end if;
    end if;
  end if;
  if (select count(*) from public.sos_alerts where user_id = _uid and created_at > now() - interval '1 minute') >= 3 then
    return;
  end if;
  insert into public.sos_alerts (user_id, ride_id, raised_by, lat, lng) values (_uid, _ride_id, _by, _lat, _lng);
end $$;

-- ---------- admin functions ----------
create or replace function public.admin_set_driver_status(_driver uuid, _status public.driver_status)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admins only'; end if;
  update public.drivers set status = _status, reviewed_at = now(),
    is_online = case when _status = 'approved' then is_online else false end
  where user_id = _driver;
  if not found then raise exception 'Driver not found'; end if;
end $$;

create or replace function public.admin_recharge_wallet(_driver uuid, _amount numeric, _note text)
returns numeric language plpgsql security definer set search_path = public as $$
declare _balance numeric;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admins only'; end if;
  if _amount is null or _amount <= 0 or _amount > 1000000 then raise exception 'Enter a recharge amount above zero'; end if;
  update public.drivers set wallet_balance = wallet_balance + round(_amount, 2) where user_id = _driver
    returning wallet_balance into _balance;
  if not found then raise exception 'Driver not found'; end if;
  insert into public.wallet_transactions (driver_id, amount, kind, note, balance_after, created_by)
  values (_driver, round(_amount, 2), 'recharge', left(coalesce(_note, ''), 200), _balance, auth.uid());
  return _balance;
end $$;

create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare _out jsonb;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admins only'; end if;
  select jsonb_build_object(
    'rides_completed', (select count(*) from public.rides where status = 'completed'),
    'rides_active', (select count(*) from public.rides where status in ('requested','accepted','in_progress')),
    'rides_cancelled', (select count(*) from public.rides where status = 'cancelled'),
    'gross_fares', (select coalesce(sum(fare_base), 0) from public.rides where status = 'completed'),
    'commission_revenue', (select coalesce(sum(commission_amount), 0) from public.rides where status = 'completed'),
    'village_revenue', (select coalesce(sum(commission_amount), 0) from public.rides where status = 'completed' and service_mode in ('village_local','village_to_city')),
    'city_revenue', (select coalesce(sum(commission_amount), 0) from public.rides where status = 'completed' and service_mode = 'city_metro'),
    'by_mode', (select coalesce(jsonb_agg(jsonb_build_object('mode', m.mode, 'rides', m.rides, 'fares', m.fares, 'commission', m.commission)), '[]'::jsonb)
      from (select service_mode::text as mode, count(*) as rides, sum(fare_base) as fares, sum(commission_amount) as commission
            from public.rides where status = 'completed' group by service_mode) m),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'rides', d.rides, 'commission', d.commission) order by d.day), '[]'::jsonb)
      from (select g.day::date as day, count(r.id) as rides, coalesce(sum(r.commission_amount), 0) as commission
            from generate_series(current_date - 13, current_date, interval '1 day') g(day)
            left join public.rides r on r.status = 'completed' and r.completed_at::date = g.day::date
            group by g.day) d),
    'drivers_total', (select count(*) from public.drivers),
    'drivers_pending', (select count(*) from public.drivers where status = 'pending'),
    'drivers_approved', (select count(*) from public.drivers where status = 'approved'),
    'drivers_online', (select count(*) from public.drivers where is_online),
    'wallet_total', (select coalesce(sum(wallet_balance), 0) from public.drivers),
    'sos_open', (select count(*) from public.sos_alerts where not resolved)
  ) into _out;
  return _out;
end $$;

-- function access: signed-in users only, except the public shared-trip lookup
revoke execute on function public.register_driver(text,text,public.vehicle_type,text,text,text,text,double precision,double precision) from public, anon;
revoke execute on function public.set_driver_online(boolean) from public, anon;
revoke execute on function public.request_ride(public.service_mode,public.vehicle_type,text,double precision,double precision,text,double precision,double precision,double precision,text) from public, anon;
revoke execute on function public.cancel_ride(uuid) from public, anon;
revoke execute on function public.list_open_requests() from public, anon;
revoke execute on function public.accept_ride(uuid) from public, anon;
revoke execute on function public.start_ride(uuid,text) from public, anon;
revoke execute on function public.complete_ride(uuid) from public, anon;
revoke execute on function public.update_ride_location(uuid,double precision,double precision) from public, anon;
revoke execute on function public.get_ride_driver(uuid) from public, anon;
revoke execute on function public.raise_sos(uuid,double precision,double precision) from public, anon;
revoke execute on function public.admin_set_driver_status(uuid,public.driver_status) from public, anon;
revoke execute on function public.admin_recharge_wallet(uuid,numeric,text) from public, anon;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.register_driver(text,text,public.vehicle_type,text,text,text,text,double precision,double precision) to authenticated;
grant execute on function public.set_driver_online(boolean) to authenticated;
grant execute on function public.request_ride(public.service_mode,public.vehicle_type,text,double precision,double precision,text,double precision,double precision,double precision,text) to authenticated;
grant execute on function public.cancel_ride(uuid) to authenticated;
grant execute on function public.list_open_requests() to authenticated;
grant execute on function public.accept_ride(uuid) to authenticated;
grant execute on function public.start_ride(uuid,text) to authenticated;
grant execute on function public.complete_ride(uuid) to authenticated;
grant execute on function public.update_ride_location(uuid,double precision,double precision) to authenticated;
grant execute on function public.get_ride_driver(uuid) to authenticated;
grant execute on function public.raise_sos(uuid,double precision,double precision) to authenticated;
grant execute on function public.admin_set_driver_status(uuid,public.driver_status) to authenticated;
grant execute on function public.admin_recharge_wallet(uuid,numeric,text) to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.get_shared_trip(uuid) to anon, authenticated;

-- ---------- document storage rules ----------
create policy "Drivers upload own documents" on storage.objects for insert to authenticated
  with check (bucket_id = 'driver-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Drivers replace own documents" on storage.objects for update to authenticated
  using (bucket_id = 'driver-docs' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'driver-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Read driver documents" on storage.objects for select to authenticated
  using (bucket_id = 'driver-docs' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select public.has_role((select auth.uid()), 'admin'))
    or (storage.filename(name) like 'selfie%' and exists (
      select 1 from public.rides r
      where r.customer_id = (select auth.uid()) and r.status in ('accepted','in_progress')
        and r.driver_id::text = (storage.foldername(name))[1]))
  ));
