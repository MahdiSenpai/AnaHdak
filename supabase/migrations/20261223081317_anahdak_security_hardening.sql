-- AnaHdak security hardening
-- Prevent profile role escalation and remove the legacy public phone field.
alter table public.profiles
  drop constraint if exists profiles_role_allowed;
alter table public.profiles
  add constraint profiles_role_allowed
  check (role in ('client', 'provider', 'both'));

alter table public.profiles
  drop column if exists phone;

revoke update on table public.profiles from authenticated;
grant update (full_name, city, bio, avatar_url) on table public.profiles to authenticated;

-- Requests: only status can be changed; participant/service identifiers are immutable.
drop policy if exists "Participants update requests safely" on public.service_requests;
drop policy if exists "Providers update requests" on public.service_requests;
drop policy if exists "Clients cancel own pending requests" on public.service_requests;

revoke update on table public.service_requests from authenticated;
grant update (status) on table public.service_requests to authenticated;

create policy "Providers update request status" on public.service_requests
for update to authenticated
using (provider_id = (select auth.uid()) and status in ('pending', 'accepted'))
with check (provider_id = (select auth.uid()) and status in ('accepted', 'declined', 'completed'));

create policy "Clients cancel own pending requests" on public.service_requests
for update to authenticated
using (requester_id = (select auth.uid()) and status = 'pending')
with check (requester_id = (select auth.uid()) and status = 'cancelled');

create or replace function public.enforce_service_request_status_transition()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  actor uuid := auth.uid();
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if actor = old.requester_id then
    if old.status <> 'pending' or new.status <> 'cancelled' then
      raise exception 'Client can only cancel a pending request';
    end if;
  elsif actor = old.provider_id then
    if old.status = 'pending' and new.status not in ('accepted', 'declined') then
      raise exception 'Provider can only accept or decline a pending request';
    elsif old.status = 'accepted' and new.status <> 'completed' then
      raise exception 'Provider can only complete an accepted request';
    else
      raise exception 'Invalid provider status transition';
    end if;
  else
    raise exception 'Not authorized to update this request';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists enforce_service_request_status_transition on public.service_requests;
create trigger enforce_service_request_status_transition
before update of status on public.service_requests
for each row execute function public.enforce_service_request_status_transition();

revoke all on function public.enforce_service_request_status_transition() from public, anon, authenticated;
