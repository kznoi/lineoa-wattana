# คู่มือ Deploy ขึ้น Vercel + PostgreSQL (Supabase / Neon) และเชื่อม LINE OA จริง

## ขั้นที่ 1: สร้างฐานข้อมูล PostgreSQL ฟรี (เลือกอย่างใดอย่างหนึ่ง)
- **Neon (แนะนำ เชื่อม Vercel ง่ายที่สุด):** สมัครที่ https://neon.tech → สร้าง Project → คัดลอก `Connection String` (`postgresql://...`)
- **Supabase:** สมัครที่ https://supabase.com → สร้าง Project → ไปที่ **Connect / Database** → คัดลอก Connection String (Session Pooler หรือ Direct)

## ขั้นที่ 2: Push โค้ดขึ้น GitHub
สร้าง Repository ใหม่บน GitHub (เช่น `lineoa-wattana`) แล้วรันในโฟลเดอร์โปรเจกต์:
```bash
git remote add origin https://github.com/<username>/lineoa-wattana.git
git branch -M main
git push -u origin main
```

## ขั้นที่ 3: Deploy บน Vercel
1. เข้าหน้า **Vercel** → กด **Add New Project** → เลือก Repository `lineoa-wattana`
2. ในช่อง **Environment Variables** ให้เพิ่มตัวแปรจากไฟล์ `.env.example`:
   - `DATABASE_URL` = Connection String ของ PostgreSQL (Neon/Supabase)
   - `NEXT_PUBLIC_APP_URL` = `https://<ชื่อเว็บของคุณ>.vercel.app`
   - `PROMPTPAY_ID` = เบอร์พร้อมเพย์หรือเลขผู้เสียภาษีรับเงินของร้าน
   - `PROMPTPAY_ACCOUNT_NAME` = ชื่อบัญชีร้าน
   - `ADMIN_PASSWORD` = รหัสผ่านเข้าหน้า `/admin`
   - `ADMIN_SESSION_SECRET` = ข้อความสุ่มยาวๆ สำหรับเข้ารหัสเซสชัน
   - `SLIP_VERIFY_PROVIDER` = `manual` (หรือ `slipok` / `easyslip` พร้อมคีย์)
   - `LINE_CHANNEL_ACCESS_TOKEN`, `LINE_CHANNEL_SECRET`, `LINE_ADMIN_GROUP_ID`, `NEXT_PUBLIC_LIFF_ID` (ใส่ตอนนี้หรือมาเพิ่มทีหลังแล้วกด Redeploy ได้)
3. กด **Deploy**

## ขั้นที่ 4: สร้างตารางและเพิ่มสินค้าจริงขึ้น PostgreSQL
นำ `DATABASE_URL` ของ PostgreSQL มาใส่ใน `.env` (หรือรันผ่าน Terminal) แล้วรันเพียงครั้งเดียว:
```bash
npx prisma db push
npm run db:seed
```

## ขั้นที่ 5: เชื่อม LINE Developers & LINE OA Manager
1. **LINE Developers → Messaging API Channel:**
   - ตั้ง **Webhook URL** = `https://<ชื่อเว็บของคุณ>.vercel.app/api/line/webhook`
   - กด **Verify** (ต้องขึ้น Success) และเปิด **Use webhook**
   - ปิด **Auto-reply messages** ใน LINE OA Manager เพื่อให้บอทตอบเองไม่ซ้อนกัน
2. **LINE Developers → LINE Login Channel → LIFF:**
   - กด **Add** → ตั้ง **Endpoint URL** = `https://<ชื่อเว็บของคุณ>.vercel.app/liff` (Size: Full)
   - นำ **LIFF ID** ไปใส่ใน Vercel Env (`NEXT_PUBLIC_LIFF_ID`) แล้วกด Redeploy
3. **LINE OA Manager → Rich Menu:**
   - ปุ่ม 1 (สั่งซื้อน้ำมันเครื่อง): Action = Link → `https://liff.line.me/<LIFF_ID>`
   - ปุ่ม 2 (แนะนำน้ำมันเครื่อง): Action = Text → `แนะนำน้ำมันเครื่อง`
   - ปุ่ม 3 (เช็คสถานะออเดอร์): Action = Text → `เช็คออเดอร์`
