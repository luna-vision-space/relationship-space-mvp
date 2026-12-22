-- Apply after 001_init.sql. A relationship requires separate authenticated votes.
begin;
alter table public.spaces add column owner_relationship boolean not null default false;
alter table public.spaces add column partner_relationship boolean not null default false;
create or replace function public.space_view(s public.spaces, actor uuid) returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('id',s.id,'label',case when s.owner_id=actor then s.label else coalesce(nullif(s.owner_shared->>'name',''),'Partner') end,
'role',case when s.owner_id=actor then 'owner' else 'partner' end,'owner',s.owner_shared,'partner',s.partner_shared,
'draft',case when s.owner_id=actor then s.draft else '{}'::jsonb end,'journal',s.journal,'joined',s.partner_id is not null,'relationship',jsonb_build_object('owner',s.owner_relationship,'partner',s.partner_relationship));
$$;
revoke all on function public.space_view(public.spaces,uuid) from public;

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
when 'stage' then
  if s.partner_id is null then raise exception 'Both participants must join'; end if;
  if jsonb_typeof(p_data->'confirmed') is distinct from 'boolean' then raise exception 'Confirmation must be boolean'; end if;
  if own then update public.spaces set owner_relationship=(p_data->>'confirmed')::boolean where id=p_id;
  else update public.spaces set partner_relationship=(p_data->>'confirmed')::boolean where id=p_id; end if;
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
create or replace function public.leave_space(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
if auth.uid() is null then raise exception 'Authentication required'; end if;
update public.spaces set partner_id=null,partner_shared='{}'::jsonb,journal='[]'::jsonb,owner_relationship=false,partner_relationship=false where id=p_id and partner_id=auth.uid();
if not found then return false; end if;
update public.invites set revoked=true where space_id=p_id;
return true;
end; $$;

commit;
