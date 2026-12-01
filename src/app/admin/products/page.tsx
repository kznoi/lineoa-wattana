"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { AdminNav } from "@/components/AdminNav";
import { BASE_TYPE_LABELS, formatTHB, type BaseType } from "@/lib/types";

interface Product {
  id: string;
  sku: string;
  brand: string;
  name: string;
  viscosity: string;
  baseType: BaseType;
  vehicleTypes: string;
  fuelTypes: string;
  minMileage: number;
  maxMileage: number;
  volumeLiters: number;
  price: number;
  stock: number;
  imageUrl: string;
  description: string;
  highlights: string;
  isActive: boolean;
}

const EMPTY_FORM = {
  sku: "",
  brand: "PTT Lubricants",
  name: "",
  viscosity: "5W-30",
  baseType: "FULL_SYNTHETIC" as BaseType,
  vehicleTypes: "CAR",
  fuelTypes: "GASOLINE",
  minMileage: 0,
  maxMileage: 300000,
  volumeLiters: 4,
  price: 1450,
  stock: 20,
  imageUrl: "",
  description: "",
  highlights: "",
  isActive: true,
};

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  const loadProducts = useCallback(async () => {
    const authRes = await fetch("/api/admin/auth");
    const authData = await authRes.json();
    if (!authData.authenticated) {
      router.push("/admin/login");
      return;
    }

    const res = await fetch("/api/products?all=true");
    const data = await res.json();
    setProducts(data.products || []);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingId(p.id);
    setForm({
      sku: p.sku,
      brand: p.brand,
      name: p.name,
      viscosity: p.viscosity,
      baseType: p.baseType,
      vehicleTypes: p.vehicleTypes,
      fuelTypes: p.fuelTypes,
      minMileage: p.minMileage,
      maxMileage: p.maxMileage,
      volumeLiters: p.volumeLiters,
      price: p.price,
      stock: p.stock,
      imageUrl: p.imageUrl || "",
      description: p.description || "",
      highlights: p.highlights || "",
      isActive: p.isActive,
    });
    setError("");
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        ...form,
        imageUrl:
          form.imageUrl.trim() ||
          `https://placehold.co/600x400/0f172a/38bdf8?text=${encodeURIComponent(
            `${form.brand} ${form.viscosity}`
          )}`,
      };

      const res = await fetch(
        editingId ? `/api/products/${editingId}` : "/api/products",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "บันทึกสินค้าไม่สำเร็จ");
        return;
      }

      setShowModal(false);
      setNotice(editingId ? "แก้ไขข้อมูลสินค้าเรียบร้อยแล้ว" : "เพิ่มสินค้าใหม่เรียบร้อยแล้ว");
      await loadProducts();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`ต้องการลบสินค้า "${p.name}" ใช่หรือไม่?`)) return;
    setNotice("");
    const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "ลบสินค้าไม่สำเร็จ");
      return;
    }
    setNotice(data.message || `ลบสินค้า "${p.name}" เรียบร้อยแล้ว`);
    await loadProducts();
  };

  const quickUpdate = async (id: string, patch: Partial<Product>) => {
    await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    await loadProducts();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav />
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">
            จัดการสินค้าน้ำมันเครื่อง ({products.length})
          </h1>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> เพิ่มสินค้าใหม่
          </button>
        </div>

        {notice && (
          <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
            <span>{notice}</span>
            <button onClick={() => setNotice("")} className="text-emerald-600 hover:text-emerald-900">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">กำลังโหลด...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">SKU / สินค้า</th>
                    <th className="px-4 py-3">ความหนืด</th>
                    <th className="px-4 py-3">ประเภทรถ/เชื้อเพลิง</th>
                    <th className="px-4 py-3">ราคา</th>
                    <th className="px-4 py-3">สต็อก</th>
                    <th className="px-4 py-3">สถานะ</th>
                    <th className="px-4 py-3 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {p.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          )}
                          <div>
                            <div className="font-bold text-slate-900">{p.name}</div>
                            <div className="text-xs text-slate-400">
                              {p.sku} • {p.brand} • {BASE_TYPE_LABELS[p.baseType]} ({p.volumeLiters}L)
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-sky-700">{p.viscosity}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{p.vehicleTypes}</div>
                        <div className="text-slate-400">{p.fuelTypes}</div>
                      </td>
                      <td className="px-4 py-3 font-bold">{formatTHB(p.price)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => quickUpdate(p.id, { stock: Math.max(0, p.stock - 1) })}
                            className="w-6 h-6 rounded border text-xs hover:bg-slate-100"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-semibold">{p.stock}</span>
                          <button
                            onClick={() => quickUpdate(p.id, { stock: p.stock + 5 })}
                            className="px-1.5 h-6 rounded border text-xs hover:bg-slate-100"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => quickUpdate(p.id, { isActive: !p.isActive })}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            p.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {p.isActive ? "เปิดขาย" : "ปิดขาย"}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-sky-100 text-slate-700 hover:text-sky-700 text-xs font-semibold transition"
                          >
                            <Pencil className="w-3.5 h-3.5" /> แก้ไข
                          </button>
                          <button
                            onClick={() => handleDelete(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> ลบ
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h2 className="font-bold text-lg">
                {editingId ? "แก้ไขข้อมูลสินค้า" : "เพิ่มสินค้าน้ำมันเครื่องใหม่"}
              </h2>
              <button onClick={() => setShowModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">รหัส SKU *</label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="เช่น MOB-5W30-4L"
                    className="w-full rounded-xl border px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ยี่ห้อ *</label>
                  <input
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full rounded-xl border px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">ชื่อสินค้า *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="เช่น Mobil 1 5W-30 (4 ลิตร)"
                  className="w-full rounded-xl border px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ความหนืด</label>
                  <input
                    required
                    value={form.viscosity}
                    onChange={(e) => setForm({ ...form, viscosity: e.target.value })}
                    className="w-full rounded-xl border px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ประเภทน้ำมัน</label>
                  <select
                    value={form.baseType}
                    onChange={(e) =>
                      setForm({ ...form, baseType: e.target.value as BaseType })
                    }
                    className="w-full rounded-xl border px-3 py-2 bg-white"
                  >
                    <option value="FULL_SYNTHETIC">สังเคราะห์แท้ 100%</option>
                    <option value="SEMI_SYNTHETIC">กึ่งสังเคราะห์</option>
                    <option value="MINERAL">น้ำมันแร่</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ปริมาณ (ลิตร)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={form.volumeLiters}
                    onChange={(e) =>
                      setForm({ ...form, volumeLiters: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ราคา (บาท) *</label>
                  <input
                    type="number"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full rounded-xl border px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">สต็อก *</label>
                  <input
                    type="number"
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className="w-full rounded-xl border px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    ประเภทรถ (CAR,PICKUP,MOTORCYCLE,HYBRID)
                  </label>
                  <input
                    required
                    value={form.vehicleTypes}
                    onChange={(e) => setForm({ ...form, vehicleTypes: e.target.value })}
                    className="w-full rounded-xl border px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    เชื้อเพลิง (GASOLINE,DIESEL,HYBRID_EV)
                  </label>
                  <input
                    required
                    value={form.fuelTypes}
                    onChange={(e) => setForm({ ...form, fuelTypes: e.target.value })}
                    className="w-full rounded-xl border px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">ลิงก์รูปสินค้า (URL)</label>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-xl border px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">คำอธิบาย</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold disabled:opacity-50"
              >
                {saving
                  ? "กำลังบันทึก..."
                  : editingId
                    ? "บันทึกการแก้ไข"
                    : "เพิ่มสินค้า"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
