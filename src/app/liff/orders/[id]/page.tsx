"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Package,
  QrCode,
  Truck,
  Upload,
  AlertTriangle,
} from "lucide-react";
import { formatTHB, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/types";

interface OrderDetail {
  id: string;
  orderNo: string;
  status: OrderStatus;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  slipImageUrl: string | null;
  slipRejectReason: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
}

interface PromptPayData {
  promptPayId: string;
  accountName: string;
  amount: number;
  qrDataUrl: string;
}

export default function LiffOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [qr, setQr] = useState<PromptPayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [error, setError] = useState("");

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}`);
      const data = await res.json();
      if (res.ok && data.order) {
        setOrder(data.order);
      }
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
    fetch(`/api/promptpay?orderId=${orderId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.qrDataUrl) setQr(data);
      });
  }, [orderId, fetchOrder]);

  const handleSlipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    setUploadMsg("");

    try {
      const formData = new FormData();
      formData.append("slip", file);
      const res = await fetch(`/api/orders/${orderId}/slip`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "อัปโหลดสลิปไม่สำเร็จ");
        return;
      }
      setOrder(data.order);
      setUploadMsg(data.verification?.message || "อัปโหลดสลิปเรียบร้อยแล้ว");
    } catch {
      setError("ไม่สามารถอัปโหลดสลิปได้ กรุณาลองใหม่");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        กำลังโหลดข้อมูลคำสั่งซื้อ...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <p className="text-slate-700 font-semibold">ไม่พบคำสั่งซื้อนี้</p>
        <Link href="/liff" className="mt-4 text-sky-600 underline text-sm">
          กลับหน้าร้าน
        </Link>
      </div>
    );
  }

  const badge = ORDER_STATUS_LABELS[order.status] || {
    label: order.status,
    color: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="sticky top-0 z-20 bg-slate-900 text-white px-4 py-3.5">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/liff" className="p-1.5 rounded-lg hover:bg-slate-800">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-sm">คำสั่งซื้อ #{order.orderNo}</h1>
              <p className="text-[11px] text-slate-400">ชำระเงิน & ติดตามสถานะ</p>
            </div>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${badge.color}`}>
            {badge.label}
          </span>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-5 space-y-5">
        {/* Status Banner */}
        {order.status === "PAID" && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 text-emerald-900">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div className="text-sm">
              <div className="font-bold">ยืนยันการชำระเงินเรียบร้อยแล้ว</div>
              <div className="text-xs text-emerald-700">
                ร้านกำลังเตรียมแพ็คและจัดส่งสินค้าให้คุณครับ
              </div>
            </div>
          </div>
        )}

        {order.status === "SLIP_SUBMITTED" && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center gap-3 text-blue-900">
            <Clock className="w-6 h-6 text-blue-600 shrink-0" />
            <div className="text-sm">
              <div className="font-bold">ได้รับสลิปแล้ว รอแอดมินตรวจสอบ</div>
              <div className="text-xs text-blue-700">
                เมื่อยืนยันยอดเรียบร้อย ระบบจะแจ้งเตือนกลับเข้าแชท LINE ทันทีครับ
              </div>
            </div>
          </div>
        )}

        {order.status === "SHIPPED" && (
          <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 flex items-center gap-3 text-purple-900">
            <Truck className="w-6 h-6 text-purple-600 shrink-0" />
            <div className="text-sm">
              <div className="font-bold">จัดส่งสินค้าแล้ว!</div>
              <div className="text-xs text-purple-800 mt-0.5">
                ขนส่ง: {order.carrier || "ขนส่งเอกชน"} • เลขพัสดุ:{" "}
                <span className="font-bold select-all">{order.trackingNumber || "-"}</span>
              </div>
            </div>
          </div>
        )}

        {order.slipRejectReason && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3 text-red-800 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <div>
              <div className="font-bold">สลิปไม่ผ่านการตรวจสอบ</div>
              <div className="text-xs">{order.slipRejectReason}</div>
            </div>
          </div>
        )}

        {/* PromptPay Payment Card */}
        {(order.status === "PENDING_PAYMENT" || order.status === "SLIP_SUBMITTED") && (
          <section className="bg-white rounded-2xl border border-slate-200 p-5 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold">
              <QrCode className="w-4 h-4" /> สแกนจ่ายด้วย PromptPay (ล็อกยอดอัตโนมัติ)
            </div>

            {qr ? (
              <div className="flex flex-col items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qr.qrDataUrl}
                  alt="PromptPay QR Code"
                  className="w-60 h-60 rounded-2xl border border-slate-200 p-2 bg-white shadow-xs"
                />
                <div className="mt-3 text-2xl font-bold text-slate-900">
                  {formatTHB(qr.amount)}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  ชื่อบัญชี: {qr.accountName} • พร้อมเพย์ {qr.promptPayId}
                </div>
              </div>
            ) : (
              <div className="py-8 text-sm text-slate-400">กำลังสร้าง QR PromptPay...</div>
            )}

            <div className="border-t pt-4">
              <label className="block w-full cursor-pointer">
                <span className="w-full py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition">
                  <Upload className="w-4 h-4" />
                  {uploading
                    ? "กำลังอัปโหลดและตรวจสลิป..."
                    : order.slipImageUrl
                      ? "อัปโหลดสลิปใหม่อีกครั้ง"
                      : "แนบสลิปโอนเงิน"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleSlipUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>

              {uploadMsg && (
                <p className="mt-2 text-xs font-medium text-emerald-700">{uploadMsg}</p>
              )}
              {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
            </div>

            {order.slipImageUrl && (
              <div className="pt-2">
                <p className="text-xs text-slate-500 mb-2">สลิปที่แนบล่าสุด:</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={order.slipImageUrl}
                  alt="Uploaded Slip"
                  className="max-h-56 mx-auto rounded-xl border border-slate-200"
                />
              </div>
            )}
          </section>
        )}

        {/* Order Details */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-sm">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <Package className="w-4 h-4 text-sky-600" />
            รายละเอียดคำสั่งซื้อ
          </div>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between">
              <span className="text-slate-700">
                {item.productName} x{item.quantity}
              </span>
              <span className="font-semibold">{formatTHB(item.lineTotal)}</span>
            </div>
          ))}
          <div className="border-t pt-2 space-y-1">
            <div className="flex justify-between text-slate-500">
              <span>ค่าจัดส่ง</span>
              <span>{order.shippingFee === 0 ? "ฟรี" : formatTHB(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between font-bold text-base">
              <span>รวมทั้งสิ้น</span>
              <span className="text-sky-600">{formatTHB(order.totalAmount)}</span>
            </div>
          </div>
          <div className="border-t pt-3 text-xs text-slate-600 space-y-1">
            <div>
              <span className="font-semibold text-slate-800">ผู้รับ:</span> {order.shippingName} (
              {order.shippingPhone})
            </div>
            <div>
              <span className="font-semibold text-slate-800">ที่อยู่:</span>{" "}
              {order.shippingAddress}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
