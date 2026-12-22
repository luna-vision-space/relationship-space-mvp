-- Apply once in a dedicated Supabase project. No service-role key in the client.
create extension if not exists pgcrypto with schema extensions;
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  check (jsonb_typeof(data)='object' and octet_length(data::text)<200000)
);
create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  partner_id uuid references auth.users(id) on delete set null,
  label text not null check (length(label) between 1 and 100),
  owner_shared jsonb not null default '{}'::jsonb,
  partner_shared jsonb not null default '{}'::jsonb,
  draft jsonb not null default '{}'::jsonb,
  journal jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  check (owner_id is distinct from partner_id),
  check(jsonb_typeof(owner_shared)='object' and jsonb_typeof(partner_shared)='object' and jsonb_typeof(draft)='object' and jsonb_typeof(journal)='array'),
  check(octet_length(owner_shared::text)<200000 and octet_length(partner_shared::text)<200000 and octet_length(draft::text)<200000 and octet_length(journal::text)<500000)
);
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  submitted_at timestamptz,
  claimed_at timestamptz,
  revoked boolean not null default false
);
alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.invites enable row level security;
-- Profiles: only self. Other tables: no direct grants or policies; narrow RPCs.
revoke all on public.spaces, public.invites from anon,authenticated;
grant select,insert,update,delete on public.profiles to authenticated;
create policy profile_self on public.profiles for all to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));

create or replace function public.space_view(s public.spaces, actor uuid) returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('id',s.id,'label',case when s.owner_id=actor then s.label else coalesce(nullif(s.owner_shared->>'name',''),'Partner') end,
'role',case when s.owner_id=actor then 'owner' else 'partner' end,'owner',s.owner_shared,'partner',s.partner_shared,
'draft',case when s.owner_id=actor then s.draft else '{}'::jsonb end,'journal',s.journal,'joined',s.partner_id is not null);
$$;
revoke all on function public.space_view(public.spaces,uuid) from public;

create or replace function public.list_spaces() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(public.space_view(s,auth.uid()) order by s.created_at desc),'[]'::jsonb)
from public.spaces s where auth.uid() is not null and (s.owner_id=auth.uid() or s.partner_id=auth.uid());
$$;
create or replace function public.create_space(p_label text) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.spaces;
begin
if auth.uid() is null then raise exception 'Authentication required'; end if;
if p_label is null or length(trim(p_label)) not between 1 and 100 then raise exception 'Invalid label'; end if;
insert into public.spaces(owner_id,label) values(auth.uid(),trim(p_label)) returning * into s;
return public.space_view(s,auth.uid());
end; $$;
create or replace function public.update_space(p_id uuid,p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.spaces; own boolean; e jsonb;
begin
select * into s from public.spaces where id=p_id and auth.uid() is not null and (owner_id=auth.uid() or partner_id=auth.uid()) for update;
if not found then raise exception 'Space unavailable'; end if;
own:=s.owner_id=auth.uid();
if jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>200000 then raise exception 'Invalid data'; end if;
case p_action
when 'share' then
  if own then update public.spaces set owner_shared=p_data where id=p_id;
  else update public.spaces set partner_shared=p_data where id=p_id; end if;
when 'draft' then
  if not own then raise exception 'Not allowed'; end if;
  update public.spaces set draft=p_data where id=p_id;
when 'label' then
  if not own then raise exception 'Not allowed'; end if;
  update public.spaces set label=trim(p_data->>'label') where id=p_id;
when 'journal_add' then
  if s.partner_id is null then raise exception 'Both participants must join'; end if;
  if length(coalesce(p_data->>'text','')) not between 1 and 5000 then raise exception 'Invalid entry'; end if;
  e:=jsonb_build_object('id',gen_random_uuid(),'text',p_data->>'text','date',now(),'author',case when own then 'owner' else 'partner' end);
  update public.spaces set journal=journal||jsonb_build_array(e) where id=p_id;
when 'journal_delete' then
  update public.spaces set journal=coalesce((select jsonb_agg(v) from jsonb_array_elements(journal) v where not (v->>'id'=p_data->>'id' and v->>'author'=case when own then 'owner' else 'partner' end)),'[]'::jsonb) where id=p_id;
else raise exception 'Unknown action';
end case;
select * into s from public.spaces where id=p_id;
return public.space_view(s,auth.uid());
end; $$;
create or replace function public.delete_space(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
if auth.uid() is null then raise exception 'Authentication required'; end if;
delete from public.spaces where id=p_id and owner_id=auth.uid();
return found;
end; $$;
create or replace function public.leave_space(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
if auth.uid() is null then raise exception 'Authentication required'; end if;
update public.spaces set partner_id=null,partner_shared='{}'::jsonb,journal='[]'::jsonb where id=p_id and partner_id=auth.uid();
if not found then return false; end if;
update public.invites set revoked=true where space_id=p_id;
return true;
end; $$;
create or replace function public.create_invite(p_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare token text;
begin
perform 1 from public.spaces where id=p_id and owner_id=auth.uid() and partner_id is null for update;
if not found then raise exception 'Not allowed or partner already joined'; end if;
update public.invites set revoked=true where space_id=p_id;
token:=encode(extensions.gen_random_bytes(32),'hex');
insert into public.invites(space_id,token_hash,expires_at) values(p_id,encode(extensions.digest(token,'sha256'),'hex'),now()+interval '7 days');
return token;
end; $$;
create or replace function public.revoke_invites(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
perform 1 from public.spaces where id=p_id and owner_id=auth.uid();
if not found then raise exception 'Not allowed'; end if;
update public.invites set revoked=true where space_id=p_id;
return true;
end; $$;
create or replace function public.invite_info(p_token text) returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('submitted',i.submitted_at is not null,'expires',i.expires_at)
from public.invites i where i.token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and not i.revoked and i.claimed_at is null and i.expires_at>now();
$$;
create or replace function public.submit_invite(p_token text,p_data jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare i public.invites;
begin
if jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>200000 then raise exception 'Invalid data'; end if;
select * into i from public.invites where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and not revoked and submitted_at is null and claimed_at is null and expires_at>now() for update;
if not found then raise exception 'Invite unavailable'; end if;
update public.spaces set partner_shared=p_data where id=i.space_id and partner_id is null;
if not found then raise exception 'Space unavailable'; end if;
update public.invites set submitted_at=now() where id=i.id;
return true;
end; $$;
create or replace function public.claim_invite(p_token text) returns boolean language plpgsql security definer set search_path='' as $$
declare i public.invites;
begin
if auth.uid() is null then raise exception 'Authentication required'; end if;
select * into i from public.invites where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and not revoked and submitted_at is not null and claimed_at is null and expires_at>now() for update;
if not found then raise exception 'Invite unavailable'; end if;
update public.spaces set partner_id=auth.uid() where id=i.space_id and owner_id<>auth.uid() and partner_id is null;
if not found then raise exception 'Space unavailable'; end if;
update public.invites set claimed_at=now() where id=i.id;
return true;
end; $$;
-- Remove default public execute; expose only intended entry points.
revoke all on function public.list_spaces(),public.create_space(text),public.update_space(uuid,text,jsonb),public.delete_space(uuid),public.leave_space(uuid),public.create_invite(uuid),public.revoke_invites(uuid),public.claim_invite(text),public.invite_info(text),public.submit_invite(text,jsonb) from public;
grant execute on function public.list_spaces(),public.create_space(text),public.update_space(uuid,text,jsonb),public.delete_space(uuid),public.leave_space(uuid),public.create_invite(uuid),public.revoke_invites(uuid),public.claim_invite(text) to authenticated;
grant execute on function public.invite_info(text),public.submit_invite(text,jsonb) to anon,authenticated;
