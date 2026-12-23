create table if not exists public.saved_search_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  keyword text,
  category text,
  city text,
  max_price numeric check (max_price is null or max_price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (nullif(trim(coalesce(keyword,'')), '') is not null or nullif(trim(coalesce(category,'')), '') is not null or nullif(trim(coalesce(city,'')), '') is not null)
);
create index if not exists saved_search_alerts_user_active_idx on public.saved_search_alerts(user_id, is_active);
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('new_service','request_received','request_status','new_message')),
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 500),
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications(user_id) where read_at is null;
alter table public.saved_search_alerts enable row level security;
alter table public.notifications enable row level security;
revoke all on public.saved_search_alerts from anon;
revoke all on public.notifications from anon;
grant select, insert, update, delete on public.saved_search_alerts to authenticated;
grant select, update on public.notifications to authenticated;
create policy "Users manage their own saved alerts" on public.saved_search_alerts for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users read their own notifications" on public.notifications for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users mark their own notifications" on public.notifications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create or replace function public.create_service_alert_notifications() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    insert into public.notifications(user_id,type,title,body,data)
    select a.user_id,'new_service','Nouveau service correspondant',left(new.title || ' · ' || new.city || ' · ' || new.price::text || ' DH',500),jsonb_build_object('service_id',new.id,'alert_id',a.id)
    from public.saved_search_alerts a where a.is_active and a.user_id <> new.provider_id
      and (nullif(trim(coalesce(a.keyword,'')),'') is null or new.title ilike '%'||trim(a.keyword)||'%' or new.description ilike '%'||trim(a.keyword)||'%')
      and (nullif(trim(coalesce(a.category,'')),'') is null or lower(a.category)=lower(new.category))
      and (nullif(trim(coalesce(a.city,'')),'') is null or lower(a.city)=lower(new.city))
      and (a.max_price is null or new.price<=a.max_price);
  end if; return new;
end $$;
revoke all on function public.create_service_alert_notifications() from public,anon,authenticated;
create trigger service_alert_notifications after insert or update of status on public.services for each row execute function public.create_service_alert_notifications();
create or replace function public.create_request_notifications() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='INSERT' then
    insert into public.notifications(user_id,type,title,body,data) values(new.provider_id,'request_received','Nouvelle demande de service','Vous avez reçu une demande pour « '||(select s.title from public.services s where s.id=new.service_id)||' ».',jsonb_build_object('request_id',new.id));
  elsif new.status is distinct from old.status then
    insert into public.notifications(user_id,type,title,body,data) values(new.requester_id,'request_status','Mise à jour de votre demande','Le statut de votre demande est maintenant : '||new.status||'.',jsonb_build_object('request_id',new.id,'status',new.status));
  end if; return new;
end $$;
revoke all on function public.create_request_notifications() from public,anon,authenticated;
create trigger request_notifications after insert or update of status on public.service_requests for each row execute function public.create_request_notifications();
create or replace function public.create_message_notifications() returns trigger language plpgsql security definer set search_path = '' as $$
declare recipient uuid; request_row public.service_requests%rowtype;
begin
  select * into request_row from public.service_requests where id=new.request_id;
  if not found then return new; end if;
  if new.sender_id=request_row.requester_id then recipient:=request_row.provider_id;
  elsif new.sender_id=request_row.provider_id then recipient:=request_row.requester_id;
  else return new; end if;
  insert into public.notifications(user_id,type,title,body,data) values(recipient,'new_message','Nouveau message',left(new.body,500),jsonb_build_object('request_id',new.request_id));
  return new;
end $$;
revoke all on function public.create_message_notifications() from public,anon,authenticated;
create trigger message_notifications after insert on public.messages for each row execute function public.create_message_notifications();
do $$ begin
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='notifications') then alter publication supabase_realtime add table public.notifications; end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='saved_search_alerts') then alter publication supabase_realtime add table public.saved_search_alerts; end if;
end $$;
