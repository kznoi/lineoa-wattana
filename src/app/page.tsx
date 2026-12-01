import Link from "next/link";
import {
  Bot,
  Droplets,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  ArrowRight,
  MessageCircle,
  Settings,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      <header className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
            <Droplets className="w-6 h-6 text-sky-400" />
          </div>
          <div>
            <div className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
              LINE OA Commerce
            </div>
            <div className="font-bold text-lg">ร้านวัฒนาน้ำมันเครื่อง</div>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link
            href="/simulator"
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition"
          >
            ทดสอบแชท LINE
          </Link>
          <Link
            href="/admin"
            className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 font-medium transition"
          >
            หน้าแอดมิน
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-16">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            พร้อมใช้งานครบวงจร: แนะนำสินค้า • สั่งซื้อ LIFF • PromptPay QR • แจ้งเตือนแอดมิน
          </span>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
            ระบบขายน้ำมันเครื่องบน{" "}
            <span className="text-sky-400">LINE Official Account</span>
          </h1>
          <p className="mt-5 text-slate-300 text-lg leading-relaxed">
            ช่วยให้ลูกค้าเลือกเบอร์ความหนืดและรุ่นน้ำมันเครื่องที่ตรงกับรถได้ทันทีผ่านแชทหรือ
            LINE LIFF พร้อมสร้าง QR PromptPay อัตโนมัติ ตรวจสลิป และแจ้งเตือนออเดอร์เข้ากลุ่ม
            LINE แอดมิน
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-12">
          <Link
            href="/liff"
            className="group rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-sky-500/60 p-6 transition flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold mb-2">หน้าร้านลูกค้า (LINE LIFF)</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                เลือกแนะนำน้ำมันเครื่องตามประเภทรถ เชื้อเพลิง เลขไมล์ ถาม AI หยิบใส่ตะกร้า
                สั่งซื้อ และรับ PromptPay QR เพื่อแนบสลิป
              </p>
            </div>
            <div className="mt-6 flex items-center text-sky-400 font-medium text-sm group-hover:translate-x-1 transition">
              เปิดหน้าร้าน LIFF <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </Link>

          <Link
            href="/simulator"
            className="group rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/60 p-6 transition flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-4">
                <MessageCircle className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold mb-2">LINE OA Chat Simulator</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                จำลองการคุยกับ LINE OA Webhook ในเครื่อง ทดสอบเมนู Guided Flow,
                Flex Message Carousel และผู้ช่วย AI โดยยังไม่ต้องผูก LINE จริง
              </p>
            </div>
            <div className="mt-6 flex items-center text-emerald-400 font-medium text-sm group-hover:translate-x-1 transition">
              เปิดตัวจำลองแชท LINE <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </Link>

          <Link
            href="/admin"
            className="group rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/60 p-6 transition flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-4">
                <Settings className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold mb-2">Admin Dashboard</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                ดูยอดขาย ตรวจสอบสลิปโอนเงิน กดอนุมัติยอดชำระ ใส่เลขพัสดุ (แจ้งลูกค้าทาง
                LINE อัตโนมัติ) และจัดการสต็อกสินค้า
              </p>
            </div>
            <div className="mt-6 flex items-center text-amber-400 font-medium text-sm group-hover:translate-x-1 transition">
              เข้าสู่ระบบหลังบ้าน <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-5 mt-12 pt-10 border-t border-slate-800/80 text-sm">
          <div className="flex gap-3">
            <Bot className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-white">Hybrid Recommendation</div>
              <p className="text-slate-400 mt-1">
                คำนวณความหนืดจากประเภทรถ/เลขไมล์ พร้อมรองรับ Gemini AI ช่วยตอบลูกค้า
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <QrCode className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-white">PromptPay QR + Slip Check</div>
              <p className="text-slate-400 mt-1">
                สร้าง QR ล็อกยอดเงินอัตโนมัติ รองรับ SlipOK / EasySlip และโหมดแอดมินตรวจเอง
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-white">Webhook พร้อมเชื่อม LINE จริง</div>
              <p className="text-slate-400 mt-1">
                ตั้งค่า Webhook URL ไปที่ <code className="text-sky-300">/api/line/webhook</code>{" "}
                และใส่คีย์ใน <code className="text-sky-300">.env</code> ก็ใช้งานจริงได้ทันที
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
