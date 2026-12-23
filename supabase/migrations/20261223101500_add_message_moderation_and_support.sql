create table if not exists public.account_moderation (
  user_id uuid primary key references auth.users(id) on delete cascade,
  warning_count integer not null default 0 check (warning_count >= 0),
  is_blocked boolean not null default false,
  blocked_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.account_moderation enable row level security;
create policy "Users can view own moderation status" on public.account_moderation
for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.account_moderation from anon, authenticated;
grant select on public.account_moderation to authenticated;

create table if not exists public.moderation_warnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid references public.service_requests(id) on delete set null,
  reason text not null default 'language',
  created_at timestamptz not null default now()
);
alter table public.moderation_warnings enable row level security;
create policy "Users can view own warnings" on public.moderation_warnings
for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.moderation_warnings from anon, authenticated;
grant select on public.moderation_warnings to authenticated;

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(subject) between 4 and 120),
  category text not null check (category in ('account_blocked','report_user','fraud','payment','service_issue','technical','other')),
  description text not null check (char_length(description) between 10 and 5000),
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  admin_reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.support_tickets enable row level security;
create policy "Users can view own support tickets" on public.support_tickets
for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can create own support tickets" on public.support_tickets
for insert to authenticated with check ((select auth.uid()) = user_id);
revoke all on public.support_tickets from anon, authenticated;
grant select, insert on public.support_tickets to authenticated;

create or replace function public.send_message_moderated(p_request_id uuid, p_body text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_normalized text;
  v_warning_count integer;
  v_blocked boolean;
  v_terms text[] := array[
    'putain','connard','connasse','encule','enculer','salope','fdp','ntm','nique ta mere',
    'merde','batard','con','conne','abruti','idiot','imbecile',
    'كلب','حمار','قحبة','شرموطة','زامل','منيوك','كس','طيز','لعن','ولد القحبة','ولد الحرام'
  ];
  v_term text;
  v_message_id uuid;
begin
  if v_user is null then return jsonb_build_object('ok',false,'code','not_authenticated'); end if;
  if p_body is null or char_length(btrim(p_body)) < 1 or char_length(p_body) > 4000 then
    return jsonb_build_object('ok',false,'code','invalid_message');
  end if;
  if not exists (select 1 from public.service_requests r where r.id=p_request_id and v_user in (r.requester_id,r.provider_id)) then
    return jsonb_build_object('ok',false,'code','not_allowed');
  end if;
  insert into public.account_moderation(user_id) values(v_user) on conflict(user_id) do nothing;
  select warning_count,is_blocked into v_warning_count,v_blocked from public.account_moderation where user_id=v_user for update;
  if v_blocked then return jsonb_build_object('ok',false,'code','account_blocked','warning_count',v_warning_count); end if;
  v_normalized := lower(coalesce(p_body,''));
  v_normalized := translate(v_normalized,'àáâäãåèéêëìíîïòóôöõùúûüçñ','aaaaaaeeeeiiiiooooouuuucn');
  v_normalized := regexp_replace(v_normalized,'[^[:alnum:]ء-ي]+',' ','g');
  foreach v_term in array v_terms loop
    if position(' ' || v_term || ' ' in ' ' || v_normalized || ' ') > 0 then
      update public.account_moderation
      set warning_count=warning_count+1,
          is_blocked=(warning_count+1>=20),
          blocked_at=case when warning_count+1>=20 then now() else blocked_at end,
          updated_at=now()
      where user_id=v_user returning warning_count,is_blocked into v_warning_count,v_blocked;
      insert into public.moderation_warnings(user_id,request_id,reason) values(v_user,p_request_id,'language');
      return jsonb_build_object('ok',false,'code',case when v_blocked then 'account_blocked' else 'profanity_detected' end,'warning_count',v_warning_count,'warning_limit',20);
    end if;
  end loop;
  insert into public.messages(request_id,sender_id,body) values(p_request_id,v_user,btrim(p_body)) returning id into v_message_id;
  return jsonb_build_object('ok',true,'message_id',v_message_id);
end;
$$;
revoke all on function public.send_message_moderated(uuid,text) from public,anon;
grant execute on function public.send_message_moderated(uuid,text) to authenticated;
revoke insert on public.messages from authenticated;
