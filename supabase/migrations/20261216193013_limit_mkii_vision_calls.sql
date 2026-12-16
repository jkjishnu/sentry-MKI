-- Count admissions separately from the historical all-provider daily total.
alter table public.sentry_vision_daily
  add column mkii_calls integer not null default 0,
  add column mkii_recent timestamptz[] not null default '{}',
  add column mkii_pause timestamptz;
create function public.sentry_mkii_gate(p_pause integer default 0)
returns integer language plpgsql set search_path='' as $$
declare
  t timestamptz := clock_timestamp();
  d date := (t at time zone 'UTC')::date;
  recent timestamptz[];
  until_time timestamptz;
  calls integer;
begin
  perform pg_advisory_xact_lock(7352871);
  insert into public.sentry_vision_daily(day,used) values(d,0) on conflict(day) do nothing;
  if p_pause > 0 then
    update public.sentry_vision_daily set mkii_pause=greatest(mkii_pause,t+make_interval(secs=>least(p_pause,86400))) where day=d;
    return p_pause;
  end if;
  select max(mkii_pause) into until_time from public.sentry_vision_daily where day>=d-1;
  select mkii_calls into calls from public.sentry_vision_daily where day=d;
  select array_agg(x order by x) into recent from public.sentry_vision_daily,
    lateral unnest(mkii_recent) x where day>=d-1 and x>t-interval '61 seconds';
  if calls>=70 then return greatest(1,ceil(extract(epoch from (((d+1)::timestamp at time zone 'UTC')-t)))::integer); end if;
  if cardinality(recent)>=2 then until_time:=greatest(until_time,recent[1]+interval '61 seconds'); end if;
  if until_time>t then return ceil(extract(epoch from until_time-t))::integer; end if;
  update public.sentry_vision_daily set used=used+1,mkii_calls=mkii_calls+1,
    mkii_recent=array_append(array(select x from unnest(mkii_recent) x where x>t-interval '61 seconds'),t) where day=d;
  return 0;
end $$;
revoke all on function public.sentry_mkii_gate(integer) from public,anon,authenticated;
grant execute on function public.sentry_mkii_gate(integer) to service_role;
