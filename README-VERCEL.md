# SAND (MOCK) — Vercel + Supabase

โปรเจกต์ข้อมูลจำลองสำหรับงานวิชาการ ระบบบริหารยานพาหนะ โรงพยาบาลสันทราย (ต้นทาง 18.92099, 98.99423)
รัน `gas/Code.gs` **เดิมโดยไม่แก้ตรรกะ** ที่ `/api/gas` บน Vercel และอ่าน–เขียนข้อมูลจาก Supabase แทน Google Sheets
หน้าเว็บ 14 หน้าเปลี่ยนแค่ `GAS_URL` เป็น `/api/gas`

## ข้อมูลจำลอง (Supabase `ejdwwgusilfklguuphwa`)
ปรับเทียบจากข้อมูลจริงของระบบ (30 พ.ค. – 13 ธ.ค. 2569) แล้ว **แทนข้อมูลบุคคลทั้งหมด**: ชื่อ ทะเบียนรถ เบอร์โทร LINE ID IP รหัสผู้ดูแล
- รถ 10 คัน เลขไมล์ปลายทางตรงของจริง · ทริป ~2,100 · ตรวจสภาพ ~1,350 · น้ำมัน · EMS 600 แถว · แจ้งซ่อม 12
- ปลายทางและระยะทางอิงสถิติจริงจาก รพ.สันทราย (รพ.นครพิงค์ 1/3 ของทริป, EMS แม่โจ้/ป่าไผ่/แม่แฝก, ปั๊ม PT หน้า รพ. ฯลฯ)
- ตารางเวร ธ.ค. 2569 + ม.ค. 2570 · ตารางงาน 245 · สลับเวร 48 · LINE 153 · access log 4,000 (สุ่มจาก 89,000)
- ทริปที่กำลังเดินทางวันนี้ 2 คัน, มีทริปที่ถูก "ปิดอัตโนมัติ" และไมล์หาย เหมือนของจริง
- รหัสสำหรับสาธิต: รหัสแดชบอร์ด/EMS = `sansai2569` · รหัสแอดมิน (แก้ไมล์/ตารางเวร) = `sansai2569`

## English version (for international presentation)
- Open `/en` (or add `?lang=en`) to switch the whole system to English; `/th` returns to Thai. A **TH | EN** toggle is shown on every page and the choice is remembered.
- Implementation: a display-layer translator (`js/i18n.js`, generated from `i18n/`) that translates UI text, placeholders, tooltips, alerts, chart labels and data values (statuses, destinations, shift codes, names) at render time. Dates switch from Buddhist Era to CE, Thai plates are transliterated (e.g. `ฮก.1186 ชม.` → `HK 1186 CM`).
- Stored data and API values remain Thai, so business logic is unchanged. Untranslated free text falls back to a glossary.
- Not translated: the monthly PDF/HTML report windows and map tiles (provider language).

## Deploy
1. push ขึ้น GitHub (`developedsystemchtk/MOCK-SAND`) → Vercel Import (Framework: Other)
2. Environment Variables:
   - `SUPABASE_URL` = `https://ejdwwgusilfklguuphwa.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = คีย์ secret จาก Supabase → Settings → API Keys (ห้ามใส่ในโค้ดหน้าเว็บ)
3. เปิด `/index.html`

## โครงสร้าง
`api/gas.js` ตัวรับคำขอ · `lib/runtime.js` ตัวจำลอง Apps Script · `lib/sheetmap.js` จับคู่ชีท↔ตาราง ·
`supabase/schema.sql` สคีมา · `test/local.js` ทดสอบ (`node test/local.js`)

## ข้อจำกัด
LINE/อีเมลไม่ส่งจริง · อัปโหลดรูปไม่เก็บไฟล์ (ลิงก์สมมติ, body ≤ ~4.5MB) · รายงาน PDF รายเดือนและ trigger อัตโนมัติใช้ไม่ได้
