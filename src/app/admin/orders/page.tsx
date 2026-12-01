"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, Truck, X, XCircle } from "lucide-react";
import { AdminNav } from "@/components/AdminNav";
import { formatTHB, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/types";

interface Order {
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
  slipVerifiedAuto: boolean;
  carrier: string | null;
  trackingNumber: string | null;
  notes: string | null;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Order | null>(null);

  const [carrier, setCarrier] = useState("Flash Express");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [saving, setSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    const res = await fetch(`/api/orders?status=${statusFilter}`);
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    const data = await res.json();
    setOrders(data.orders || []);
    setLoading(false);
  }, [statusFilter, router]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateOrder = async (orderId: string, payload: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setSelected(data.order);
        await loadOrders();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav />
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-900">
            จัดการคำสั่งซื้อ & ตรวจสลิป
          </h1>
          <div className="flex gap-1.5 flex-wrap">
            {["ALL", "PENDING_PAYMENT", "SLIP_SUBMITTED", "PAID", "SHIPPED"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  statusFilter === st
                    ? "bg-slate-900 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {st === "ALL"
                  ? "ทั้งหมด"
                  : ORDER_STATUS_LABELS[st as OrderStatus]?.label || st}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">กำลังโหลด...</div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              ไม่มีคำสั่งซื้อในหมวดหมู่นี้
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">ออเดอร์</th>
                    <th className="px-4 py-3">ลูกค้า</th>
                    <th className="px-4 py-3">ยอดสุทธิ</th>
                    <th className="px-4 py-3">สลิป</th>
                    <th className="px-4 py-3">สถานะ</th>
                    <th className="px-4 py-3">เลขพัสดุ</th>
                    <th className="px-4 py-3 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => {
                    const badge = ORDER_STATUS_LABELS[order.status] || {
                      label: order.status,
                      color: "bg-slate-100 text-slate-700",
                    };
                    return (
                      <tr key={order.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {order.orderNo}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{order.shippingName}</div>
                          <div className="text-xs text-slate-400">{order.shippingPhone}</div>
                        </td>
                        <td className="px-4 py-3 font-bold">{formatTHB(order.totalAmount)}</td>
                        <td className="px-4 py-3 text-xs">
                          {order.slipImageUrl ? (
                            <span className="text-emerald-700 font-semibold">มีสลิปแล้ว</span>
                          ) : (
                            <span className="text-slate-400">ยังไม่แนบ</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${badge.color}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {order.trackingNumber ? (
                            <div>
                              <div className="font-semibold">{order.trackingNumber}</div>
                              <div className="text-slate-400">{order.carrier}</div>
                            </div>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => {
                              setSelected(order);
                              setCarrier(order.carrier || "Flash Express");
                              setTrackingNumber(order.trackingNumber || "");
                              setRejectReason("");
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-sky-600 text-white text-xs font-semibold transition"
                          >
                            <Eye className="w-3.5 h-3.5" /> ตรวจสอบ
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Order Detail & Slip Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl p-6 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="font-bold text-lg">ออเดอร์ #{selected.orderNo}</h2>
                <p className="text-xs text-slate-500">
                  {selected.shippingName} • {selected.shippingPhone}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {/* Left: Order info */}
              <div className="space-y-3 text-sm">
                <div className="bg-slate-50 rounded-2xl p-4 space-y-2">
                  <div className="font-bold text-slate-800">รายการสินค้า</div>
                  {selected.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-xs">
                      <span>
                        {item.productName} x{item.quantity}
                      </span>
                      <span className="font-semibold">{formatTHB(item.lineTotal)}</span>
                    </div>
                  ))}
                  <div className="border-t pt-2 flex justify-between font-bold text-base">
                    <span>ยอดสุทธิ</span>
                    <span className="text-sky-600">{formatTHB(selected.totalAmount)}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  <div className="font-bold text-slate-800">ที่อยู่จัดส่ง:</div>
                  <p>{selected.shippingAddress}</p>
                  {selected.notes && (
                    <p className="text-amber-700">หมายเหตุ: {selected.notes}</p>
                  )}
                </div>

                {/* Tracking Number Form */}
                <div className="border-t pt-3 space-y-2">
                  <div className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-purple-600" />
                    บันทึกการจัดส่ง & แจ้งเลขพัสดุเข้า LINE ลูกค้า
                  </div>
                  <select
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="Flash Express">Flash Express</option>
                    <option value="Kerry Express">Kerry Express</option>
                    <option value="J&T Express">J&T Express</option>
                    <option value="ไปรษณีย์ไทย EMS">ไปรษณีย์ไทย EMS</option>
                  </select>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="กรอกเลขพัสดุ เช่น TH123456789"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    disabled={saving || !trackingNumber.trim()}
                    onClick={() =>
                      updateOrder(selected.id, {
                        status: "SHIPPED",
                        carrier,
                        trackingNumber: trackingNumber.trim(),
                      })
                    }
                    className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    บันทึกเลขพัสดุ & เปลี่ยนสถานะเป็นจัดส่งแล้ว
                  </button>
                </div>
              </div>

              {/* Right: Slip verification */}
              <div className="space-y-3">
                <div className="font-bold text-sm text-slate-800">หลักฐานการโอนเงิน (สลิป)</div>
                {selected.slipImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selected.slipImageUrl}
                    alt="Payment Slip"
                    className="w-full max-h-72 object-contain rounded-2xl border border-slate-200 bg-slate-50"
                  />
                ) : (
                  <div className="h-44 rounded-2xl border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400">
                    ลูกค้ายังไม่ได้แนบสลิป
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    disabled={saving}
                    onClick={() => updateOrder(selected.id, { status: "PAID" })}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" /> อนุมัติยอดชำระ
                  </button>
                </div>

                <div className="space-y-1.5 pt-2 border-t">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="ระบุเหตุผลหากปฏิเสธสลิป เช่น ยอดไม่ครบ / สลิปไม่ชัด"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    disabled={saving || !rejectReason.trim()}
                    onClick={() =>
                      updateOrder(selected.id, {
                        status: "PENDING_PAYMENT",
                        slipRejectReason: rejectReason.trim(),
                      })
                    }
                    className="w-full py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" /> ปฏิเสธสลิป (แจ้งลูกค้าส่งใหม่)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
