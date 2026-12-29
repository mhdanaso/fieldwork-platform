-- Private, plain-text conversations attached to an existing work application.
-- Apply after 001_community.sql. No Realtime publication or service-role key needed.
begin;

create table public.brief_messages (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null,
  member_id uuid not null,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  foreign key (brief_id, member_id) references public.work_requests(brief_id, member_id) on delete cascade
);
create index brief_messages_thread_idx on public.brief_messages(brief_id, member_id, created_at desc, id desc);
create index brief_messages_sender_idx on public.brief_messages(sender_id);

alter table public.brief_messages enable row level security;
revoke all on public.brief_messages from public, anon, authenticated;
grant select on public.brief_messages to authenticated;
grant insert (brief_id, member_id, sender_id, body) on public.brief_messages to authenticated;

create policy message_participants_read on public.brief_messages for select to authenticated using (
  exists (
    select 1 from public.work_requests r join public.briefs b on b.id = r.brief_id
    where r.brief_id = brief_messages.brief_id and r.member_id = brief_messages.member_id
      and ((select auth.uid()) = r.member_id or (select auth.uid()) = b.owner_id)
  )
);
create policy message_participants_send on public.brief_messages for insert to authenticated with check (
  sender_id = (select auth.uid()) and exists (
    select 1 from public.work_requests r join public.briefs b on b.id = r.brief_id
    where r.brief_id = brief_messages.brief_id and r.member_id = brief_messages.member_id
      and ((select auth.uid()) = r.member_id or (select auth.uid()) = b.owner_id)
  )
);
-- No browser update/delete policy: message author, timestamp, and conversation are immutable.
commit;
