create table if not exists public.investment_resource_links (
  id          text primary key,
  title_en    text not null,
  title_ar    text not null,
  desc_en     text,
  desc_ar     text,
  url         text not null,
  icon        text default '📎',
  color       text default '#006C35',
  sort_order  integer default 0
);

alter table public.investment_resource_links enable row level security;

create policy "Anyone reads investment_resource_links"
  on public.investment_resource_links for select using (true);

create policy "Admins manage investment_resource_links"
  on public.investment_resource_links for all
  using (exists (select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'role'='admin'))
  with check (exists (select 1 from auth.users where id = auth.uid() and raw_user_meta_data->>'role'='admin'));

insert into public.investment_resource_links (id, title_en, title_ar, desc_en, desc_ar, url, icon, color, sort_order) values
('r1', 'Ministry of Investment (MISA)', 'هيئة الاستثمار (ميسا)', 'One-stop shop for investment licenses and services', 'النافذة الواحدة للتراخيص وخدمات الاستثمار', 'https://misa.gov.sa', '🏛️', '#006C35', 1),
('r2', 'Ministry of Commerce', 'وزارة التجارة', 'Business registration and commercial regulations', 'تسجيل الأعمال والأنظمة التجارية', 'https://mc.gov.sa', '📋', '#2563EB', 2),
('r3', 'Monshaat (SME Authority)', 'منشآت', 'Support for small and medium enterprises', 'دعم المشاريع الصغيرة والمتوسطة', 'https://monshaat.gov.sa', '🚀', '#C9A84C', 3),
('r4', 'ZATCA (Tax Authority)', 'هيئة الزكاة والضريبة', 'Tax registration and compliance', 'التسجيل الضريبي والامتثال', 'https://zatca.gov.sa', '💰', '#DC2626', 4),
('r5', 'NEOM', 'نيوم', 'The $500B mega-city project', 'مشروع المدينة العملاقة بقيمة 500 مليار دولار', 'https://neom.com', '🌆', '#7C3AED', 5),
('r6', 'Invest Saudi', 'استثمر في السعودية', 'Investment opportunities platform', 'منصة فرص الاستثمار', 'https://investsaudi.sa', '📈', '#16A34A', 6)
on conflict (id) do nothing;
