# ร้านวัฒนาน้ำมันเครื่อง — LINE OA Motor Oil Commerce

ระบบขายน้ำมันเครื่องบน **LINE Official Account (LINE OA)** พัฒนาด้วย **Next.js (App Router + TypeScript)**, **Prisma (SQLite / PostgreSQL)**, และ **LINE Messaging API + LIFF**

## ฟีเจอร์หลัก
1. **ระบบแนะนำน้ำมันเครื่องแบบ Hybrid**
   - แบบกดเลือกเงื่อนไข (ประเภทรถ → เชื้อเพลิง → เลขไมล์) ผ่าน Quick Reply บน LINE OA และ Oil Finder บน LIFF
   - แบบ AI ช่วยตอบคำถาม (รองรับ Gemini API และมีระบบวิเคราะห์ภาษาไทยสำรองเมื่อไม่ได้ใส่ API Key)
2. **หน้าร้านสั่งซื้อผ่าน LINE LIFF (`/liff`)**
   - ค้นหา กรองตามเบอร์ความหนืด หยิบใส่ตะกร้า กรอกที่อยู่จัดส่ง และติดตามสถานะคำสั่งซื้อ
3. **ระบบชำระเงิน PromptPay QR + ตรวจสลิป (`/liff/orders/[id]`)**
   - สร้าง PromptPay QR Code ล็อกยอดเงินอัตโนมัติตามออเดอร์
   - รองรับแนบสลิปผ่านหน้า LIFF หรือส่งรูปเข้าแชท LINE OA โดยตรง
   - รองรับตรวจสลิปอัตโนมัติผ่าน **SlipOK** / **EasySlip** และโหมดแอดมินตรวจเอง (`manual`)
4. **ระบบแจ้งเตือนคำสั่งซื้อ & Admin Dashboard (`/admin`)**
   - แจ้งเตือนออเดอร์ใหม่/สลิปใหม่เข้ากลุ่ม LINE แอดมิน
   - ตรวจสอบสลิป กดอนุมัติ/ปฏิเสธ กรอกเลขพัสดุ (ส่งแจ้งเตือนลูกค้ากลับเข้าแชท LINE อัตโนมัติ) และจัดการสต็อกสินค้า
5. **LINE OA Chat Simulator (`/simulator`)**
   - ทดสอบ LINE Webhook, Guided Flow, Flex Message Carousel และผู้ช่วย AI ในเบราว์เซอร์ได้ทันทีโดยยังไม่ต้องเชื่อม LINE จริง

---

## การเริ่มต้นใช้งานในเครื่อง (Local Development)

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

เปิดเบราว์เซอร์ที่ `http://localhost:3000`
- หน้าร้านลูกค้า (LIFF): `http://localhost:3000/liff`
- ตัวจำลองแชท LINE OA: `http://localhost:3000/simulator`
- หน้าแอดมิน: `http://localhost:3000/admin` (รหัสผ่านเริ่มต้น: `admin1234` ตั้งค่าใน `.env`)

---

## การเชื่อมต่อ LINE OA จริง
คัดลอก `.env.example` เป็น `.env` แล้วกรอกค่าต่อไปนี้:
- `NEXT_PUBLIC_APP_URL`: URL ที่เป็น HTTPS ของเซิร์ฟเวอร์ (เช่น Vercel หรือ ngrok)
- `LINE_CHANNEL_ACCESS_TOKEN` และ `LINE_CHANNEL_SECRET`: จาก LINE Developers Console (Messaging API)
- ตั้งค่า **Webhook URL** ใน LINE Developers Console เป็น: `https://<your-domain>/api/line/webhook`
- `LINE_ADMIN_GROUP_ID`: Group ID ของกลุ่ม LINE แอดมินสำหรับรับแจ้งเตือนออเดอร์
- `NEXT_PUBLIC_LIFF_ID`: LIFF ID ที่ชี้ Endpoint URL มาที่ `https://<your-domain>/liff`
- `PROMPTPAY_ID`: เบอร์โทรศัพท์ 10 หลัก หรือเลขประจำตัวผู้เสียภาษี 13 หลักรับเงินพร้อมเพย์
- `SLIP_VERIFY_PROVIDER`: เลือก `manual`, `slipok`, หรือ `easyslip`
- `GEMINI_API_KEY`: (ไม่บังคับ) สำหรับเปิดโหมด AI ตอบคำถามด้วย Gemini

## การทดสอบ
```bash
npm test
npm run build
```
