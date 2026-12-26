-- A brand with no name yet can send a request or book a call: the name may be null, but never empty.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

select lives_ok($$insert into public.requests (path, product, brand, contact, contact_channel, email, notice_version)
  values ('Starting', 'Hoodies', null, 'new@brand.test', 'email', 'new@brand.test', 'v')$$,
  'a request may come with no brand name');
select throws_ok($$insert into public.requests (path, product, brand, contact, contact_channel, email, notice_version)
  values ('Starting', 'Hoodies', '', 'new@brand.test', 'email', 'new@brand.test', 'v')$$,
  '23514', null, 'an empty brand name is not stored: it is null');
select lives_ok($$insert into public.bookings (kind, starts_at, ends_at, name, phone, email, brand, notice_version)
  values ('phone', now() + interval '3 days', now() + interval '3 days 30 minutes', 'Mona', '0101 143 5406', 'mona@x.test', null, 'v')$$,
  'a call may be booked with no brand name');
select throws_ok($$insert into public.bookings (kind, starts_at, ends_at, name, phone, email, brand, notice_version)
  values ('phone', now() + interval '4 days', now() + interval '4 days 30 minutes', 'Mona', '0101 143 5406', 'mona@x.test', '', 'v')$$,
  '23514', null, 'nor an empty one on a booking');

select * from finish();
rollback;
