"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Banknote,
  Clock,
  Package,
  Truck,
} from "lucide-react";
import { AdminNav } from "@/components/AdminNav";
import { formatTHB, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/types";

interface Order {
  id: string;
  orderNo: string;
  status: OrderStatus;
  totalAmount: number;
  shippingName: string;
  shippingPhone: string;
  createdAt: string;
  items: { id: string; productName: string; quantity: number }[];
}

interface Product {
  id: string;
  name: string;
  stock: number;
  isActive: boolean;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetch("/api/orders"), fetch("/api/products?all=true")])
      .then(async ([ordRes, prodRes]) => {
        if (ordRes.status === 401) {
          router.push("/admin/login");
          return;
        }
        const ordData = await ordRes.json();
        const prodData = await prodRes.json();
        setOrders(ordData.orders || []);
        setProducts(prodData.products || []);
      })
      .finally(() => setLoading(false));
  }, [router]);

  const paidRevenue = orders
    .filter((o) => ["PAID", "PACKING", "SHIPPED", "COMPLETED"].includes(o.status))
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingSlips = orders.filter((o) => o.status === "SLIP_SUBMITTED").length;
  const readyToShip = orders.filter((o) => o.status === "PAID" || o.status === "PACKING").length;
  const lowStock = products.filter((p) => p.isActive && p.stock <= 5).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav />
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">ภาพรวมร้านค้า</h1>
          <Link
            href="/admin/orders"
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
          >
            จัดการออเดอร์ทั้งหมด
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>ยอดขายที่ยืนยันแล้ว</span>
              <Banknote className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {formatTHB(paidRevenue)}
            </div>
            <div className="text-xs text-slate-400 mt-1">จากทั้งหมด {orders.length} ออเดอร์</div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>สลิปรอตรวจสอบ</span>
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-blue-600 mt-2">{pendingSlips}</div>
            <div className="text-xs text-slate-400 mt-1">ต้องกดอนุมัติยอดชำระ</div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>รอจัดส่ง / ใส่เลขพัสดุ</span>
              <Truck className="w-5 h-5 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-purple-600 mt-2">{readyToShip}</div>
            <div className="text-xs text-slate-400 mt-1">ชำระเงินเรียบร้อยแล้ว</div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>สินค้าใกล้หมด (≤5)</span>
              <AlertCircle className="w-5 h-5 text-amber-600" />
            </div>
            <div className="text-2xl font-bold text-amber-600 mt-2">{lowStock}</div>
            <div className="text-xs text-slate-400 mt-1">จากสินค้า {products.length} รายการ</div>
          </div>
        </div>

        {/* Recent Orders */}
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b flex items-center justify-between">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-sky-600" />
              คำสั่งซื้อล่าสุด
            </h2>
            <Link href="/admin/orders" className="text-xs text-sky-600 font-semibold hover:underline">
              ดูทั้งหมด →
            </Link>
          </div>
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">กำลังโหลด...</div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              ยังไม่มีคำสั่งซื้อ ลองทดสอบสั่งซื้อผ่าน{" "}
              <Link href="/liff" className="text-sky-600 underline">
                หน้าร้าน LIFF
              </Link>{" "}
              ได้เลยครับ
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">เลขที่ออเดอร์</th>
                    <th className="px-5 py-3">ลูกค้า</th>
                    <th className="px-5 py-3">รายการ</th>
                    <th className="px-5 py-3">ยอดรวม</th>
                    <th className="px-5 py-3">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.slice(0, 8).map((order) => {
                    const badge = ORDER_STATUS_LABELS[order.status] || {
                      label: order.status,
                      color: "bg-slate-100 text-slate-700",
                    };
                    return (
                      <tr key={order.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          {order.orderNo}
                        </td>
                        <td className="px-5 py-3">
                          <div>{order.shippingName}</div>
                          <div className="text-xs text-slate-400">{order.shippingPhone}</div>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">
                          {order.items.map((i) => `${i.productName} x${i.quantity}`).join(", ")}
                        </td>
                        <td className="px-5 py-3 font-bold text-slate-900">
                          {formatTHB(order.totalAmount)}
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${badge.color}`}>
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
