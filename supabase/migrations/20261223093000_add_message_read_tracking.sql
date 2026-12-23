alter table public.messages add column if not exists read_at timestamptz;
create index if not exists messages_request_created_idx on public.messages(request_id, created_at desc);
revoke update on public.messages from authenticated;
grant update (read_at) on public.messages to authenticated;
drop policy if exists "Request parties mark received messages as read" on public.messages;
create policy "Request parties mark received messages as read"
on public.messages for update to authenticated
using (
  sender_id <> (select auth.uid())
  and exists (
    select 1 from public.service_requests r
    where r.id = messages.request_id
      and ((select auth.uid()) = r.requester_id or (select auth.uid()) = r.provider_id)
  )
)
with check (
  sender_id <> (select auth.uid())
  and exists (
    select 1 from public.service_requests r
    where r.id = messages.request_id
      and ((select auth.uid()) = r.requester_id or (select auth.uid()) = r.provider_id)
  )
);