-- ข้อมูลสาธิตเพิ่มเติม (รันซ้ำได้): ตารางรายงาน, การเติมน้ำมันล่าสุด, รูปตัวอย่าง
create table if not exists public.sand_reports (ym text primary key, pdf_base64 text not null, updated_at timestamptz not null default now());
alter table public.sand_reports enable row level security;

update public.sand_mile_logs set fuel_liters=24.10, fuel_price=1000 where trip_id in (
  select trip_id from public.sand_mile_logs where trip_date >= (now() at time zone 'Asia/Bangkok')::date - 1 order by logged_at desc limit 4)
  and fuel_liters is null;

update public.sand_mile_logs set
  fuel_bill_url = case when fuel_liters>0 then 'https://raw.githubusercontent.com/developedsystemchtk/MOCK-SAND/main/assets/mock/fuel-out.jpg' else fuel_bill_url end,
  fuel_bill_return_url = case when return_fuel_liters>0 then 'https://raw.githubusercontent.com/developedsystemchtk/MOCK-SAND/main/assets/mock/fuel-return.jpg' else fuel_bill_return_url end,
  car_photo_out = 'https://raw.githubusercontent.com/developedsystemchtk/MOCK-SAND/main/assets/mock/car-out.jpg',
  car_photo_return = case when mile_end is not null then 'https://raw.githubusercontent.com/developedsystemchtk/MOCK-SAND/main/assets/mock/car-return.jpg' end
where trip_date >= (now() at time zone 'Asia/Bangkok')::date - 14;

update public.sand_check_logs set has_photo=true, drive_links_urls='https://raw.githubusercontent.com/developedsystemchtk/MOCK-SAND/main/assets/mock/check.jpg'
where check_date >= (now() at time zone 'Asia/Bangkok')::date - 14;
