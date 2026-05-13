create table if not exists public.site_contact (
  id          text primary key,
  email       text not null,
  phone       text not null,
  phone_href  text,
  address_en  text not null,
  address_ar  text not null,
  maps_url    text,
  updated_at  timestamptz default now()
);

alter table public.site_contact enable row level security;

create policy "Anyone reads site_contact"
  on public.site_contact for select using (true);

create policy "Admins manage site_contact"
  on public.site_contact for all
  using (exists (select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'role'='admin'))
  with check (exists (select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'role'='admin'));

insert into public.site_contact (id, email, phone, phone_href, address_en, address_ar, maps_url) values
(
  'main',
  'saudi-getaway@uhb.edu.sa',
  '+966 13 000 0000',
  'tel:+966130000000',
  'University of Hafr Al Batin — College of Computer Science and Information Technology, Hafr Al Batin, Saudi Arabia',
  'جامعة حفر الباطن — كلية علوم الحاسب وتقنية المعلومات، حفر الباطن، المملكة العربية السعودية',
  'https://www.google.com/maps/search/?api=1&query=University+of+Hafr+Al+Batin'
)
on conflict (id) do nothing;
