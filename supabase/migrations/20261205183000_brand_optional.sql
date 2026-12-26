-- The brand name is optional on the request form and on Book a call (Mazen, 5 Dec 2026): a new brand may
-- have no name yet. The forms send an empty name as null; a name that is given still takes 1 to 200 characters.
-- Nothing stored changes: every row so far has a name.
alter table public.requests alter column brand drop not null;
alter table public.bookings alter column brand drop not null;

comment on column public.requests.brand is 'The brand name, or null when the brand has no name yet.';
comment on column public.bookings.brand is 'The brand name, or null when the brand has no name yet.';
