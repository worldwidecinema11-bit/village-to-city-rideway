
drop function public.start_ride(uuid, text);
create function public.start_ride(_ride uuid, _otp text)
returns boolean language plpgsql security definer set search_path = public as $$
declare _r public.rides; _o public.ride_otps;
begin
  select * into _r from public.rides where id = _ride and driver_id = auth.uid() for update;
  if not found or _r.status <> 'accepted' then raise exception 'Ride not found'; end if;
  select * into _o from public.ride_otps where ride_id = _ride for update;
  if _o.attempts >= 5 then raise exception 'Too many wrong codes. Ask the customer to cancel and rebook'; end if;
  if _o.otp <> _otp then
    update public.ride_otps set attempts = attempts + 1 where ride_id = _ride;
    return false;
  end if;
  update public.rides set status = 'in_progress', started_at = now() where id = _ride;
  return true;
end $$;
revoke execute on function public.start_ride(uuid, text) from public, anon;
grant execute on function public.start_ride(uuid, text) to authenticated;

drop function public.raise_sos(uuid, double precision, double precision);
create function public.raise_sos(_ride uuid default null, _lat double precision default null, _lng double precision default null)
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
revoke execute on function public.raise_sos(uuid, double precision, double precision) from public, anon;
grant execute on function public.raise_sos(uuid, double precision, double precision) to authenticated;
