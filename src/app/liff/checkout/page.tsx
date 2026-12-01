"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, MapPin, ShoppingBag } from "lucide-react";
import { formatTHB } from "@/lib/types";

interface Product {
  id: string;
  name: string;
  price: number;
  viscosity: string;
}

interface CartEntry {
  product: Product;
  quantity: number;
}

const CART_STORAGE_KEY = "wattana_liff_cart";

export default function LiffCheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [shippingName, setShippingName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [lineUserId, setLineUserId] = useState("liff-demo-user");

  useEffect(() => {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) {
      setLoading(false);
      return;
    }

    fetch("/api/products")
      .then((r) => r.json())
      .then((data) => {
        const products: Product[] = data.products || [];
        const parsed: { productId: string; quantity: number }[] = JSON.parse(saved);
        const mapped = parsed
          .map((c) => {
            const p = products.find((x) => x.id === c.productId);
            return p ? { product: p, quantity: c.quantity } : null;
          })
          .filter((x): x is CartEntry => Boolean(x));
        setItems(mapped);
      })
      .finally(() => setLoading(false));

    const storedUser = localStorage.getItem("wattana_line_user_id");
    if (storedUser) setLineUserId(storedUser);
  }, []);

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const shippingFee = subtotal >= 1500 ? 0 : 60;
  const totalAmount = subtotal + shippingFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lineUserId,
          displayName: shippingName,
          shippingName,
          shippingPhone,
          shippingAddress,
          notes,
          items: items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "สร้างคำสั่งซื้อไม่สำเร็จ");
        return;
      }
      localStorage.removeItem(CART_STORAGE_KEY);
      router.push(`/liff/orders/${data.order.id}`);
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        กำลังเตรียมข้อมูลคำสั่งซื้อ...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <ShoppingBag className="w-12 h-12 text-slate-300 mb-3" />
        <h1 className="font-bold text-lg text-slate-800">ยังไม่มีสินค้าในตะกร้า</h1>
        <Link
          href="/liff"
          className="mt-4 px-5 py-2.5 rounded-xl bg-sky-600 text-white font-semibold text-sm"
        >
          กลับไปเลือกน้ำมันเครื่อง
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="sticky top-0 z-20 bg-slate-900 text-white px-4 py-3.5">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <Link href="/liff" className="p-1.5 rounded-lg hover:bg-slate-800">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="font-bold text-base">ยืนยันคำสั่งซื้อและที่อยู่จัดส่ง</h1>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-5 space-y-5">
        {/* Order Summary */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h2 className="font-bold text-sm text-slate-800">รายการสินค้า</h2>
          {items.map(({ product, quantity }) => (
            <div key={product.id} className="flex justify-between text-sm">
              <span className="text-slate-700">
                {product.name} <span className="text-slate-400">x{quantity}</span>
              </span>
              <span className="font-semibold">
                {formatTHB(product.price * quantity)}
              </span>
            </div>
          ))}
          <div className="border-t pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>ค่าจัดส่ง</span>
              <span>{shippingFee === 0 ? "ส่งฟรี!" : formatTHB(shippingFee)}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-slate-900">
              <span>ยอดชำระสุทธิ (PromptPay)</span>
              <span className="text-sky-600">{formatTHB(totalAmount)}</span>
            </div>
          </div>
        </section>

        {/* Shipping Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
        >
          <div className="flex items-center gap-2 font-bold text-sm text-slate-800">
            <MapPin className="w-4 h-4 text-sky-600" />
            ข้อมูลการจัดส่ง
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              ชื่อ-นามสกุล ผู้รับ *
            </label>
            <input
              required
              type="text"
              value={shippingName}
              onChange={(e) => setShippingName(e.target.value)}
              placeholder="เช่น สมชาย ใจดี"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              เบอร์โทรศัพท์ *
            </label>
            <input
              required
              type="tel"
              value={shippingPhone}
              onChange={(e) => setShippingPhone(e.target.value)}
              placeholder="0812345678"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              ที่อยู่จัดส่ง (บ้านเลขที่ ถนน ตำบล อำเภอ จังหวัด รหัสไปรษณีย์) *
            </label>
            <textarea
              required
              rows={3}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="123/4 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพฯ 10110"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              หมายเหตุเพิ่มเติม (เช่น รุ่นรถ / ต้องการไส้กรองเพิ่ม)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ไม่บังคับ"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <CheckCircle2 className="w-5 h-5" />
            {submitting
              ? "กำลังสร้างคำสั่งซื้อ..."
              : `ยืนยันสั่งซื้อ (${formatTHB(totalAmount)})`}
          </button>
        </form>
      </main>
    </div>
  );
}
