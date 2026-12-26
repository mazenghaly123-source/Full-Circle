-- The pieces a brand designs on the site travel with its request, whole and within limits, and only the person who
-- sent them (or staff) can read them back. Every form keeps the language it was sent in.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

truncate public.requests, public.messages, public.contact_consents, public.notifications, public.clients cascade;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'Lina@Brand.test'),
  ('00000000-0000-0000-0000-0000000000d2', 'omar@other.test');
create temp table design (d jsonb) on commit drop;
insert into design values ('{"pieces": [{"piece": "Hoodie", "picks": {"fit": "Oversized"}, "colours": [{"n": "Bone", "qty": 80}]}], "pack": "Branded box", "ship": ["Egypt"]}');
insert into public.requests (code, path, product, brand, contact, contact_channel, email, status, notice_version, sample, lang, created_at)
  select x.code, 'Starting', 'Hoodies', null, x.email, 'email', x.email, x.status, 'v', case when x.designed then d end, x.lang, now() - x.ago
  from design, (values
    ('FC-9401', 'lina@brand.test', 'new', true, 'ar', interval '2 days'),
    ('FC-9402', 'lina@brand.test', 'converted', true, 'ar', interval '1 day'),
    ('FC-9403', 'lina@brand.test', 'closed', true, 'en', interval '3 hours'),
    ('FC-9404', 'lina@brand.test', 'new', false, 'en', interval '2 hours'),
    ('FC-9405', 'omar@other.test', 'new', true, 'en', interval '1 hour')) x (code, email, status, designed, lang, ago);

-- what may be stored
select is((select lang from public.requests where code = 'FC-9401'), 'ar', 'a request keeps the language it was sent in');
select throws_ok($$update public.requests set lang = 'fr' where code = 'FC-9401'$$, '23514', null, 'only the site''s two languages');
select throws_ok($$update public.requests set sample = '[]' where code = 'FC-9401'$$, '23514', null, 'a design is an object');
select throws_ok($$update public.requests set sample = '{"pieces": "Hoodie"}' where code = 'FC-9401'$$, '23514', null, 'with a list of pieces');
select throws_ok($$update public.requests set sample = '{"pieces": []}' where code = 'FC-9401'$$, '23514', null, 'of at least one');
select throws_ok($$update public.requests set sample = jsonb_build_object('pieces', (select jsonb_agg(d -> 'pieces' -> 0) from design, generate_series(1, 7))) where code = 'FC-9401'$$,
  '23514', null, 'and six at most');
select throws_ok($$update public.requests set sample = jsonb_build_object('pieces', jsonb_build_array(repeat('x', 17000))) where code = 'FC-9401'$$, '23514', null, 'and of a sensible size');
insert into public.messages (name, contact, contact_channel, email, text, notice_version) values ('Mona', 'mona@x.test', 'email', 'mona@x.test', 'Hi', 'v');
select is((select lang from public.messages where name = 'Mona'), 'en', 'a form that says nothing is in English');

-- who may read it
set local role anon;
select throws_ok('select * from public.my_designs()', '42501', null, 'the publishable key cannot list designs');
select throws_ok('select sample from public.requests', '42501', null, 'nor read them from the table');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated"}';
select results_eq($$select code from public.my_designs()$$, $$values ('FC-9402'), ('FC-9401')$$,
  'a person sees the designs they sent, newest first; a closed request''s and an undesigned one''s are left out');
select is((select sample -> 'pieces' -> 0 ->> 'piece' from public.my_designs() limit 1), 'Hoodie', 'whole');
select is((select count(*)::int from public.requests), 0, 'and still reads no row of the requests table itself');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated"}';
select results_eq($$select code from public.my_designs()$$, $$values ('FC-9405')$$, 'another person sees only their own');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000ff", "role": "authenticated"}';
select is((select count(*)::int from public.my_designs()), 0, 'a session with no account sees none');
reset role;

select * from finish();
rollback;
