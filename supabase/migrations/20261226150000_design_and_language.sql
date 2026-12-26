-- Design your sample and the Arabic site (Mazen, 26 Dec 2026). Adds only: no row changes, no function is dropped.
-- sample: the pieces a brand designed on the site, as it sent them with its request (supabase/functions/_shared/sample.ts
--   checks them: only options the site offers, at most 6 pieces). Null when it sent none.
-- lang: the language the form was sent in, so what goes back to the client is in it.
alter table public.requests
  add column sample jsonb check (
    case when sample is null then true
      when jsonb_typeof(sample) <> 'object' or jsonb_typeof(sample -> 'pieces') is distinct from 'array' then false
      else jsonb_array_length(sample -> 'pieces') between 1 and 6 and octet_length(sample::text) <= 16000 end),
  add column lang text not null default 'en' check (lang in ('en', 'ar'));
alter table public.messages add column lang text not null default 'en' check (lang in ('en', 'ar'));
alter table public.bookings add column lang text not null default 'en' check (lang in ('en', 'ar'));
comment on column public.requests.sample is 'The pieces designed on the site and sent with the request: { pieces: [{ piece, picks, colours }], pack, ship }.';
comment on column public.requests.lang is 'The language the form was sent in: en or ar.';
comment on column public.messages.lang is 'The language the form was sent in: en or ar.';
comment on column public.bookings.lang is 'The language the form was sent in: en or ar.';

-- The designs of the signed-in person's own requests, by code, for the tracking page. my_requests stays as it is
-- (a new column there would mean dropping it): the page puts the two together. The rule is the same as there: only
-- requests sent with their account's email.
create function public.my_designs() returns table (code text, sample jsonb)
language sql stable security definer set search_path = ''
as $$ select q.code, q.sample from public.requests q
  where q.email = (select lower(u.email) from auth.users u where u.id = (select auth.uid()))
    and q.sample is not null and q.status <> 'closed'
  order by q.created_at desc, q.id desc limit 50 $$;
comment on function public.my_designs() is 'The pieces the signed-in person designed on the site and sent with their requests.';

revoke all on function public.my_designs() from public, anon;
grant execute on function public.my_designs() to authenticated;
