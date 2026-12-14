'use strict';
/**
 * จับคู่ "ชีทเดิมของ SAND (หัวคอลัมน์ภาษาไทย)" -> ตาราง Supabase
 * col = [หัวคอลัมน์ในชีท, คอลัมน์ในฐานข้อมูล | null, ชนิดข้อมูล, ค่าเริ่มต้นเมื่ออ่านถ้า null]
 *
 * ชนิดข้อมูล: t=ข้อความ i=จำนวนเต็ม n=ทศนิยม d=วันที่ tm=เวลา ts=timestamptz
 *            b=boolean ตรงๆ  bm=boolean แสดงเป็น "มี"/"" j=jsonb (เป็นสตริง JSON ในชีท)
 * คอลัมน์ที่เป็น null = คอลัมน์ที่ชีทมี แต่ฐานข้อมูลไม่เก็บ (อ่านได้ค่าเริ่มต้น เขียนแล้วทิ้ง)
 */
const T = (h, c) => [h, c, 't'];
const SHEETS = [
  {
    sheet: 'CheckLog', table: 'sand_check_logs', pk: 'id', order: 'id.asc',
    cols: [
      ['Timestamp', 'logged_at', 'ts'], ['วันที่', 'check_date', 'd'], ['เวลา', 'check_time', 'tm'],
      T('ทะเบียน/ประเภทรถ', 'plate'), T('พนักงานขับรถ', 'driver'), ['เลขไมล์', 'odometer', 'i'],
      T('น้ำมันเครื่อง', 'eq_oil'), T('แบตเตอรี่', 'eq_battery'), T('ยาง', 'eq_tire'),
      T('ระดับน้ำมันเชื้อเพลิง', 'fuel_level'), T('เติมน้ำมัน', 'fuel_fill'),
      T('กระจก', 'glass'), T('เบรค', 'brake'), T('น้ำหม้อน้ำ', 'coolant'), T('ช่วงล่าง', 'suspension'),
      T('ระดับน้ำมันเครื่อง 2', 'oil_level2'), T('ลมยาง', 'tire_pressure'), T('ไฟหน้า', 'headlight'),
      T('ไฟท้าย', 'taillight'), T('ไฟถอย', 'reverse_light'), T('แตร', 'horn'), T('ที่ปัดน้ำฝน', 'wiper'),
      T('แอร์', 'aircon'), T('ความสะอาดนอก', 'clean_out'), T('ความสะอาดใน', 'clean_in'),
      T('หมายเหตุ', 'note'), ['มีรูปแนบ', 'has_photo', 'bm'], T('DriveLinks', 'drive_links'),
      T('DriveLinks_URLs', 'drive_links_urls'), T('ระดับ O₂ (PSI)', 'o2_psi'), T('แสงไฟฉุกเฉิน', 'emergency_light'),
      T('เสียงไซเรน', 'siren'), T('เปลและระบบล็อกเปล', 'stretcher'), T('เครื่อง Suction', 'suction'),
      T('AED/Defibrillator', 'aed'), T('IP ผู้บันทึก', 'ip')
    ]
  },
  {
    sheet: 'MileLog', table: 'sand_mile_logs', pk: 'trip_id', order: 'logged_at.asc,trip_id.asc',
    // หัวคอลัมน์ตรงกับชีท MileLog จริงของระบบ (29 คอลัมน์)
    cols: [
      T('TripID', 'trip_id'), ['timestamps', 'logged_at', 'ts'], ['วันที่', 'trip_date', 'd'], ['เวลาออก', 'depart_time', 'tm'],
      T('ทะเบียน/รถ', 'plate'), T('พนักงานขับรถ', 'driver'), T('ปลายทาง', 'destination'),
      ['ไมล์เริ่มต้น', 'mile_start', 'i'], ['ไมล์สิ้นสุด', 'mile_end', 'i'], ['ระยะทาง(กม.)', 'distance_km', 'i'],
      ['เวลากลับ', 'return_time', 'tm'], T('สถานะ', 'status'), ['น้ำมันที่เติม(ลิตร)', 'fuel_liters', 'n'],
      ['ราคาน้ำมัน(บาท)', 'fuel_price', 'n'], T('หมายเหตุ', 'note'), T('รูปบิลน้ำมัน', 'fuel_bill_url'),
      T('รูปบิลน้ำมันขากลับ', 'fuel_bill_return_url'), T('จุดขอใช้รถ', 'request_point'), T('รูปสภาพรถขากลับ', 'car_photo_return'),
      ['ระยะทางที่หายไป (กม.)', 'lost_km', 'i'], ['รูปสภาพรถ', null, 't'], T('ตรวจพบเติมน้ำมัน(ปลายทาง)', 'fuel_detected'),
      T('รูปสภาพรถก่อนออก', 'car_photo_out'), T('IP ผู้บันทึก(ออกรถ)', 'ip_start'), T('IP ผู้บันทึก(ปิดงาน)', 'ip_end'),
      T('ตรวจพบเปลี่ยนออกซิเจน(ปลายทาง)', 'o2_changed'), ['', null, 't'], ['ลิตรเติมขากลับ', 'return_fuel_liters', 'n'],
      ['ราคาเติมขากลับ(บาท)', 'return_fuel_price', 'n']
    ]
  },
  {
    sheet: 'EMSLog', table: 'sand_ems_logs', pk: 'id', order: 'id.asc',
    cols: [
      ['Timestamp', 'logged_at', 'ts'], ['วันที่', 'check_date', 'd'], ['เวลา', 'check_time', 'tm'],
      T('รถ EMS', 'plate'), T('ผู้ตรวจ', 'inspector'), T('รหัสอุปกรณ์', 'item_code'), T('ชื่ออุปกรณ์', 'item_name'),
      T('หมวด', 'category'), T('สถานะ', 'item_status'), ['วันหมดอายุ', 'expiry_date', 'd'], T('หมายเหตุ', 'note'),
      ['ผลรวม', 'total_items', 'i'], ['ผ่าน', 'passed', 'i'], ['ไม่ผ่าน/ขาด/ชำรุด', 'failed', 'i']
    ]
  },
  {
    sheet: 'Vehicles', table: 'sand_vehicles', pk: 'plate', order: 'plate.asc',
    cols: [
      T('ทะเบียน', 'plate'), T('ประเภท', 'vehicle_type'), T('ผู้รับผิดชอบ', 'responsible'), T('สถานะ', 'status'),
      T('ผู้ขับปัจจุบัน', 'current_driver'), T('ปลายทาง', 'destination'), ['อัปเดตล่าสุด', 'updated_at', 'ts'],
      T('ประเภทระบบ', 'system_type'), T('หมายเหตุ', 'note')
    ]
  },
  {
    sheet: 'Config', table: 'sand_config', pk: 'key', order: 'key.asc', filter: 'key=not.like.PROP:*',
    cols: [T('Key', 'key'), T('Value', 'value'), T('Description', 'description')]
  },
  {
    sheet: 'Locations', table: 'sand_locations', pk: 'name', order: 'name.asc',
    cols: [T('ชื่อจุดหมาย', 'name'), ['ละติจูด', 'lat', 'n'], ['ลองจิจูด', 'lng', 'n'], T('ปักหมุดโดย', 'pinned_by'), ['วันที่ปักหมุด', 'pinned_at', 'd']]
  },
  {
    sheet: 'AccessLog', table: 'sand_access_logs', pk: 'id', order: 'id.asc', appendOnly: true,
    cols: [['Timestamp', 'logged_at', 'ts'], T('Action', 'action'), T('ClientIP', 'client_ip'), T('Authorized', 'authorized'), T('ผู้บันทึก', 'actor'), T('ทะเบียน/รถ', 'plate')]
  },
  {
    sheet: 'PendingMileEdits', table: 'sand_mile_edit_requests', pk: 'request_id', order: 'created_at.asc,request_id.asc',
    cols: [
      T('RequestID', 'request_id'), T('ประเภทคำขอ', 'request_type'), ['Timestamp', 'created_at', 'ts'], T('TripID', 'trip_id'),
      T('ทะเบียน/รถ', 'plate'), ['ฟิลด์ที่แก้(JSON)', 'fields', 'j'], ['ค่าเดิม(JSON)', 'old_values', 'j'], ['ค่าใหม่(JSON)', 'new_values', 'j'],
      T('ผู้ขอแก้', 'requested_by'), T('เหตุผล', 'reason'), T('สถานะ', 'status'), T('ผู้ตัดสินใจ', 'decided_by'),
      ['เวลาที่ตัดสินใจ', 'decided_at', 'ts'], T('หมายเหตุการปฏิเสธ', 'reject_note')
    ]
  },
  {
    sheet: 'MileEditLog', table: 'sand_mile_edit_logs', pk: 'id', order: 'id.asc',
    cols: [
      ['Timestamp', 'logged_at', 'ts'], T('TripID', 'trip_id'), T('ทะเบียน/รถ', 'plate'), T('ฟิลด์ที่แก้', 'field_name'),
      T('ค่าเดิม', 'old_value'), T('ค่าใหม่', 'new_value'), T('ผู้ขอแก้', 'requested_by'), T('บทบาท', 'role'),
      T('เหตุผล', 'reason'), T('ผู้อนุมัติ', 'approved_by'), ['เวลาที่อนุมัติ', 'approved_at', 'ts'], T('สถานะ', 'status')
    ]
  },
  {
    sheet: 'FuelLog', table: 'sand_fuel_logs', pk: 'id', order: 'id.asc',
    cols: [
      ['วันเวลาที่บันทึก', 'logged_at', 'ts'], T('TripID', 'trip_id'), T('ทะเบียน/รถ', 'plate'), ['จำนวนลิตร', 'liters', 'n'],
      ['จำนวนเงิน(บาท)', 'amount_baht', 'n'], T('ประเภท', 'kind'), T('ผู้บันทึก', 'recorded_by'), T('เหตุผล/หมายเหตุ', 'note')
    ]
  },
  {
    sheet: 'RepairLog', table: 'sand_repairs', pk: 'repair_id', order: 'created_at.asc,repair_id.asc',
    cols: [
      T('RepairID', 'repair_id'), ['Timestamp', 'created_at', 'ts'], ['วันที่แจ้ง', 'report_date', 'd'], T('ทะเบียนรถ', 'plate'),
      T('แจ้งซ่อมไปยัง', 'send_to'), T('ชื่อสถานที่', 'place_name'), T('ความเร่งด่วน', 'urgency'),
      ['วันนัดหมาย', 'appointment_date', 'd'], ['วันเข้าซ่อม', 'in_date', 'd'], ['วันนัดรับ', 'pickup_date', 'd'], ['วันซ่อมเสร็จ', 'done_date', 'd'],
      T('อาการ', 'symptom'), T('รายการซ่อม', 'repair_items'), T('ผู้ส่งซ่อม', 'sender'), T('เบอร์โทรผู้ส่ง', 'sender_phone'),
      T('ผู้รับรถออก', 'receiver'), T('เบอร์โทรผู้รับ', 'receiver_phone'), ['ค่าซ่อม(บาท)', 'cost_baht', 'n'],
      T('สถานะ', 'status'), T('หมายเหตุ', 'note'), T('PhotoUrls', 'photo_urls'), ['UpdatedAt', 'updated_at', 'ts']
    ]
  },
  {
    sheet: 'SatisfactionLog', table: 'sand_satisfaction', pk: 'id', order: 'id.asc',
    cols: [
      ['Timestamp', 'logged_at', 'ts'], ['วันที่', 'sat_date', 'd'], ['เวลา', 'sat_time', 'tm'], ['คะแนน (1-5)', 'score', 'i'],
      T('ระดับความพึงพอใจ', 'level'), T('จุดประสงค์การใช้รถ', 'purpose'), T('ทะเบียน/ประเภทรถ', 'plate'), T('พนักงานขับรถ', 'driver'),
      T('ข้อเสนอแนะ', 'suggestion'), T('รูปภาพหลักฐาน (URLs)', 'photo_urls'), T('วีดีโอหลักฐาน (URLs)', 'video_urls')
    ]
  },
  {
    sheet: 'Feedback', table: 'sand_feedback', pk: 'id', order: 'id.asc',
    cols: [['Timestamp', 'logged_at', 'ts'], ['วันที่', 'fb_date', 'd'], ['เวลา', 'fb_time', 'tm'], T('ประเภท', 'kind'), T('ข้อความ', 'message'), T('หน้า', 'page')]
  },
  {
    sheet: 'ตารางงาน', table: 'sand_jobs', pk: 'job_id', order: 'job_date.asc,job_id.asc',
    cols: [
      T('JobID', 'job_id'), ['วันที่', 'job_date', 'd'], T('ผู้ขอรถ', 'requester'), ['จำนวนคน', 'people_count', 'i'],
      T('ภารกิจ/คำสั่งงาน', 'mission'), T('สถานที่ไป', 'destination'), ['เวลาไป', 'time_out', 'tm'], ['เวลากลับ', 'time_back', 'tm'],
      T('ผู้ไปส่ง', 'escort'), T('รถที่ใช้', 'plate'), T('เวรของ', 'duty_of'), T('บันทึกโดย', 'recorded_by'),
      T('เบอร์โทรผู้บันทึก', 'recorder_phone'), T('สถานะ', 'status'), ['บันทึกเมื่อ', 'recorded_at', 'ts'], ['แก้ไขล่าสุด', 'updated_at', 'ts']
    ]
  },
  {
    sheet: 'ScheduleEditLog', table: 'sand_schedule_edit_logs', pk: 'id', order: 'id.asc',
    cols: [['เวลา', 'logged_at', 'ts'], T('ผู้แก้ไข', 'editor'), T('ชีท', 'sheet'), T('วันที่', 'edit_date'), T('ชื่อพนักงาน', 'staff_name'), T('เวรเดิม', 'old_shift'), T('เวรใหม่', 'new_shift'), T('หมายเหตุ', 'note')]
  },
  {
    sheet: 'SwapRequests', table: 'sand_swap_requests', pk: 'request_id', order: 'created_at.asc,request_id.asc',
    cols: [
      T('RequestID', 'request_id'), T('เดือน', 'month'), T('ชื่อผู้ขอแลก', 'requester_name'), T('เบอร์ผู้ขอแลก', 'requester_phone'),
      ['วันที่เดิมของผู้ขอแลก', 'requester_old_date', 'd'], T('เวรเดิมของผู้ขอแลก', 'requester_old_shift'),
      T('ชื่อผู้รับแลก', 'receiver_name'), ['วันที่เดิมของผู้รับแลก', 'receiver_old_date', 'd'], T('เวรเดิมของผู้รับแลก', 'receiver_old_shift'),
      T('เหตุผล', 'reason'), T('สถานะ', 'status'), ['บันทึกเมื่อ', 'created_at', 'ts'], T('ดำเนินการโดย', 'handled_by'),
      ['ดำเนินการเมื่อ', 'handled_at', 'ts'], T('เหตุผลที่ปฏิเสธ', 'reject_reason'), T('DocURL', 'doc_url'), T('PdfURL', 'pdf_url'),
      T('ประเภทคำขอ', 'request_kind'), T('ส่วนที่ยก', 'part')
    ]
  },
  {
    sheet: 'LineUsers', table: 'sand_line_users', pk: 'user_id', order: 'registered_at.asc,user_id.asc',
    cols: [
      T('UserId', 'user_id'), T('DisplayName', 'display_name'), ['ลงทะเบียนเมื่อ', 'registered_at', 'ts'], T('สถานะ', 'status'),
      ['ข้อความล่าสุดเมื่อ', 'last_message_at', 'ts'], T('บทบาท', 'role'), T('เบอร์โทร (พขร.)', 'phone'), ['เปิดรับข้อความ', 'receive_enabled', 'b']
    ]
  },
  {
    sheet: 'LineReportSchedule', table: 'sand_line_schedules', pk: 'key', order: 'key.asc',
    cols: [T('Key', 'key'), T('ชื่อรายงาน', 'label'), ['ชั่วโมง', 'hour', 'i'], ['นาที', 'minute', 'i'], T('วัน (ว่าง=ทุกวันจ-ศ)', 'weekday'), ['เปิดใช้งาน', 'enabled', 'b']]
  },
  {
    sheet: 'LineSendLog', table: 'sand_line_send_logs', pk: 'id', order: 'id.asc',
    cols: [
      ['LogID', 'id', 'i'], ['เวลา', 'sent_at', 'ts'], ['สถานะ', null, 't', 'สำเร็จ'], T('บัญชี', 'channel'), ['Token (4 ตัวท้าย)', null, 't', '****'],
      ['ที่มา', 'triggered_by', 't'], T('Key', 'message_key'), T('ชื่อข้อความ', 'message_key'), ['โหมด', null, 't', 'push'],
      ['ผู้รับ (คน)', 'recipient_count', 'i'], ['ข้อความ/คน', null, 'i', 1], ['โควต้าที่ใช้', 'recipient_count', 'i'], ['ยิง API (ครั้ง)', 'success_count', 'i'],
      ['ล้มเหลว (ครั้ง)', 'fail_count', 'i'], ['บทบาท', null, 't', ''], ['สั่งโดย', 'triggered_by', 't'], ['HTTP', null, 'i', 200],
      ['Error', null, 't', ''], ['LINE Request ID', null, 't', ''], T('ตัวอย่างย่อ', 'preview'), T('ข้อความเต็ม', 'preview')
    ]
  }
];

module.exports = { SHEETS };
