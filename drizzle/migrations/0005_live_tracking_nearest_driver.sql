alter table public.drivers
  add column last_lat double precision,
  add column last_lng double precision,
  add column last_loc_at timestamp with time zone;
alter table public.rides
  add column declined_driver_ids uuid[] not null default '{}',
  add column matched_auto boolean not null default false;
create index rides_active_status_idx on public.rides (status) where status in ('requested','accepted','in_progress');
create index drivers_online_idx on public.drivers (vehicle_type) where is_online;

create function public.update_driver_location(_lat double precision, _lng double precision)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  if auth.uid() is null or _lat is null or _lng is null or abs(_lat) > 90 or abs(_lng) > 180 then return; end if;
  update public.drivers set last_lat = _lat, last_lng = _lng, last_loc_at = now()
  where user_id = auth.uid() and status = 'approved';
  update public.rides set driver_lat = _lat, driver_lng = _lng, driver_loc_at = now()
  where driver_id = auth.uid() and status in ('accepted','in_progress');
end $function$;
revoke execute on function public.update_driver_location(double precision, double precision) from public, anon;
grant execute on function public.update_driver_location(double precision, double precision) to authenticated, service_role;

-- Internal: assigns a requested ride to the nearest eligible online driver. Not callable from the app.
create function public.match_ride(_ride uuid)
 returns uuid language plpgsql security definer set search_path to 'public'
as $function$
declare _r public.rides; _pct numeric; _female boolean; _drv uuid; _lat double precision; _lng double precision; _at timestamptz;
begin
  select * into _r from public.rides where id = _ride for update;
  if not found or _r.status <> 'requested' then return null; end if;
  select commission_percent into _pct from public.app_settings;
  select (p.gender = 'female') is true into _female from public.profiles p where p.id = _r.customer_id;

  select d.user_id,
    case when d.last_loc_at > now() - interval '15 minutes' then d.last_lat end,
    case when d.last_loc_at > now() - interval '15 minutes' then d.last_lng end,
    case when d.last_loc_at > now() - interval '15 minutes' then d.last_loc_at end
  into _drv, _lat, _lng, _at
  from public.drivers d
  where d.status = 'approved' and d.is_online and d.vehicle_type = _r.vehicle_type
    and d.user_id <> _r.customer_id
    and d.user_id <> all (_r.declined_driver_ids)
    and d.wallet_balance >= round(_r.fare_base * _pct / 100, 2)
    and (not _r.women_only or d.gender = 'female')
    and (not d.women_passengers_only or coalesce(_female, false))
    and not exists (select 1 from public.rides x where x.driver_id = d.user_id
      and (x.status in ('accepted','in_progress') or (x.status = 'completed' and x.payment_status = 'unpaid')))
    and public.haversine_km(
      case when d.last_loc_at > now() - interval '15 minutes' then d.last_lat else d.base_lat end,
      case when d.last_loc_at > now() - interval '15 minutes' then d.last_lng else d.base_lng end,
      _r.pickup_lat, _r.pickup_lng) <= 60
  order by public.haversine_km(
      case when d.last_loc_at > now() - interval '15 minutes' then d.last_lat else d.base_lat end,
      case when d.last_loc_at > now() - interval '15 minutes' then d.last_lng else d.base_lng end,
      _r.pickup_lat, _r.pickup_lng)
  limit 1
  for update of d skip locked;

  if _drv is null then return null; end if;
  update public.rides set driver_id = _drv, status = 'accepted', accepted_at = now(), matched_auto = true,
    driver_lat = _lat, driver_lng = _lng, driver_loc_at = _at
  where id = _ride;
  return _drv;
end $function$;
revoke execute on function public.match_ride(uuid) from public, anon, authenticated;

create function public.rides_auto_match()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  perform public.match_ride(new.id);
  return null;
end $function$;
revoke execute on function public.rides_auto_match() from public, anon, authenticated;
create trigger rides_auto_match after insert on public.rides
  for each row when (new.status = 'requested') execute function public.rides_auto_match();

create or replace function public.cancel_ride(_ride uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare _uid uuid := auth.uid(); _r public.rides;
begin
  select * into _r from public.rides where id = _ride for update;
  if not found then raise exception 'Ride not found'; end if;
  if _r.customer_id = _uid then
    if _r.status not in ('requested','accepted') then raise exception 'This ride can no longer be cancelled'; end if;
    update public.rides set status = 'cancelled' where id = _ride;
  elsif _r.driver_id = _uid then
    if _r.status <> 'accepted' then raise exception 'This ride can no longer be released'; end if;
    update public.rides set status = 'requested', driver_id = null, accepted_at = null, safety_confirmed_at = null,
      matched_auto = false, driver_lat = null, driver_lng = null, driver_loc_at = null,
      declined_driver_ids = array_append(declined_driver_ids, _uid)
    where id = _ride;
    perform public.match_ride(_ride);
  else
    raise exception 'Ride not found';
  end if;
end $function$;

create or replace function public.list_open_requests()
 returns table(id uuid, service_mode public.service_mode, pickup_address text, drop_address text, distance_km numeric, fare_base numeric, pickup_distance_km numeric, commission_estimate numeric, created_at timestamp with time zone, women_only boolean)
 language plpgsql stable security definer set search_path to 'public'
as $function$
declare _d public.drivers; _pct numeric; _lat double precision; _lng double precision;
begin
  select * into _d from public.drivers d where d.user_id = auth.uid();
  if not found or _d.status <> 'approved' or not _d.is_online then return; end if;
  select commission_percent into _pct from public.app_settings;
  if _d.last_loc_at > now() - interval '15 minutes' then _lat := _d.last_lat; _lng := _d.last_lng;
  else _lat := _d.base_lat; _lng := _d.base_lng; end if;
  return query
    select r.id, r.service_mode, r.pickup_address, r.drop_address, r.distance_km, r.fare_base,
      round(public.haversine_km(_lat, _lng, r.pickup_lat, r.pickup_lng)::numeric, 1),
      round(r.fare_base * _pct / 100, 2), r.created_at, r.women_only
    from public.rides r
    where r.status = 'requested' and r.vehicle_type = _d.vehicle_type and r.customer_id <> _d.user_id
      and _d.user_id <> all (r.declined_driver_ids)
      and (not r.women_only or _d.gender = 'female')
      and (not _d.women_passengers_only
           or exists (select 1 from public.profiles p where p.id = r.customer_id and p.gender = 'female'))
      and public.haversine_km(_lat, _lng, r.pickup_lat, r.pickup_lng) <= 60
    order by public.haversine_km(_lat, _lng, r.pickup_lat, r.pickup_lng), r.created_at
    limit 30;
end $function$;