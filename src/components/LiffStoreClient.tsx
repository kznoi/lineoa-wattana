"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bot,
  Car,
  Droplets,
  Minus,
  Plus,
  Search,
  Send,
  ShoppingCart,
  Sparkles,
  X,
} from "lucide-react";
import {
  BASE_TYPE_LABELS,
  formatTHB,
  type BaseType,
  type FuelType,
  type VehicleType,
} from "@/lib/types";

interface Product {
  id: string;
  sku: string;
  brand: string;
  name: string;
  viscosity: string;
  baseType: BaseType;
  vehicleTypes: string;
  fuelTypes: string;
  volumeLiters: number;
  price: number;
  stock: number;
  imageUrl: string;
  description: string;
  highlights: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface RecResult {
  mode: string;
  summary: string;
  recommendations: { product: Product; score: number; reasons: string[] }[];
}

const CART_STORAGE_KEY = "wattana_liff_cart";

export function LiffStoreClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viscosityFilter, setViscosityFilter] = useState("ALL");

  const [vehicleType, setVehicleType] = useState<VehicleType>("CAR");
  const [fuelType, setFuelType] = useState<FuelType>("GASOLINE");
  const [mileage, setMileage] = useState<number>(60000);
  const [recLoading, setRecLoading] = useState(false);
  const [recResult, setRecResult] = useState<RecResult | null>(null);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiReply, setAiReply] = useState<RecResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((data) => {
        const list: Product[] = data.products || [];
        setProducts(list);

        const saved = localStorage.getItem(CART_STORAGE_KEY);
        let initialCart: CartItem[] = [];
        if (saved) {
          try {
            const parsed: { productId: string; quantity: number }[] = JSON.parse(saved);
            initialCart = parsed
              .map((item) => {
                const p = list.find((x) => x.id === item.productId);
                return p ? { product: p, quantity: item.quantity } : null;
              })
              .filter((x): x is CartItem => Boolean(x));
          } catch {
            initialCart = [];
          }
        }

        const addId = searchParams.get("add");
        if (addId) {
          const target = list.find((x) => x.id === addId);
          if (target) {
            const idx = initialCart.findIndex((i) => i.product.id === target.id);
            if (idx >= 0) {
              initialCart[idx] = {
                ...initialCart[idx],
                quantity: initialCart[idx].quantity + 1,
              };
            } else {
              initialCart.push({ product: target, quantity: 1 });
            }
            setCartOpen(true);
          }
        }
        setCart(initialCart);
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  useEffect(() => {
    if (!loading) {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })))
      );
    }
  }, [cart, loading]);

  const viscosities = useMemo(() => {
    const set = new Set(products.map((p) => p.viscosity));
    return ["ALL", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (viscosityFilter !== "ALL" && p.viscosity !== viscosityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.viscosity.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, viscosityFilter, search]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(product.stock, i.quantity + 1) }
            : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId
            ? { ...i, quantity: Math.min(i.product.stock, i.quantity + delta) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

  const runOilFinder = async () => {
    setRecLoading(true);
    try {
      const effectiveFuel: FuelType =
        vehicleType === "MOTORCYCLE"
          ? "GASOLINE"
          : vehicleType === "HYBRID"
            ? "HYBRID_EV"
            : fuelType;
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleType, fuelType: effectiveFuel, mileage }),
      });
      const data = await res.json();
      setRecResult(data);
    } finally {
      setRecLoading(false);
    }
  };

  const askAiAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: aiInput }),
      });
      const data = await res.json();
      setAiReply(data);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <header className="sticky top-0 z-30 bg-slate-900 text-white px-4 py-3.5 shadow-md">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
              <Droplets className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight">ร้านวัฒนาน้ำมันเครื่อง</h1>
              <p className="text-[11px] text-sky-300">LINE OA Official Store • ส่งฟรีเมื่อครบ ฿1,500</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAiOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition"
            >
              <Bot className="w-4 h-4" /> ถาม AI
            </button>
            <Link href="/" className="text-xs text-slate-300 hover:text-white px-2 py-1">
              หน้าแรก
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-6">
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-sky-600" />
            <h2 className="font-bold text-slate-900">
              ระบบแนะนำน้ำมันเครื่องตรงรุ่นรถ (Oil Finder)
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ประเภทรถ</label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="CAR">รถเก๋ง / SUV</option>
                <option value="HYBRID">รถยนต์ไฮบริด (Hybrid)</option>
                <option value="PICKUP">รถกระบะ / PPV</option>
                <option value="MOTORCYCLE">รถมอเตอร์ไซค์</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">เชื้อเพลิง</label>
              <select
                value={
                  vehicleType === "MOTORCYCLE"
                    ? "GASOLINE"
                    : vehicleType === "HYBRID"
                      ? "HYBRID_EV"
                      : fuelType
                }
                disabled={vehicleType === "MOTORCYCLE" || vehicleType === "HYBRID"}
                onChange={(e) => setFuelType(e.target.value as FuelType)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white disabled:bg-slate-100"
              >
                <option value="GASOLINE">เบนซิน / แก๊สโซฮอล์ / LPG</option>
                <option value="DIESEL">ดีเซล / คอมมอนเรล</option>
                <option value="HYBRID_EV">ไฮบริด</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                เลขไมล์ปัจจุบัน (กม.)
              </label>
              <select
                value={mileage}
                onChange={(e) => setMileage(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
              >
                <option value={25000}>ไม่เกิน 50,000 กม. (รถใหม่)</option>
                <option value={75000}>50,000 - 100,000 กม.</option>
                <option value={140000}>มากกว่า 100,000 กม. (ไมล์สูง)</option>
              </select>
            </div>
          </div>

          <button
            onClick={runOilFinder}
            disabled={recLoading}
            className="mt-4 w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <Car className="w-4 h-4" />
            {recLoading ? "กำลังวิเคราะห์รุ่นที่เหมาะสม..." : "แนะนำน้ำมันเครื่องสำหรับรถคันนี้"}
          </button>

          {recResult && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-sm text-sky-900 bg-sky-50 border border-sky-200 rounded-xl p-3 mb-3">
                {recResult.summary}
              </p>
              <div className="grid sm:grid-cols-3 gap-3">
                {recResult.recommendations.map(({ product, reasons }) => (
                  <div
                    key={product.id}
                    className="rounded-xl border border-sky-200 bg-white p-3 flex flex-col justify-between shadow-xs"
                  >
                    <div>
                      <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                        {product.viscosity}
                      </span>
                      <div className="font-bold text-sm text-slate-900 mt-1.5 line-clamp-2">
                        {product.name}
                      </div>
                      <p className="text-xs text-emerald-700 mt-1">✓ {reasons[0]}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        {formatTHB(product.price)}
                      </span>
                      <button
                        onClick={() => addToCart(product)}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                      >
                        + ใส่ตะกร้า
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหายี่ห้อ รุ่น หรือเบอร์ความหนืด เช่น 5W-30, Shell, ดีเซล..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {viscosities.map((v) => (
              <button
                key={v}
                onClick={() => setViscosityFilter(v)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
                  viscosityFilter === v
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {v === "ALL" ? "ทั้งหมด" : v}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-bold text-slate-900 mb-3">
            สินค้าทั้งหมด ({filteredProducts.length} รายการ)
          </h2>
          {loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              กำลังโหลดรายการน้ำมันเครื่อง...
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {filteredProducts.map((product) => {
                const inCart = cart.find((c) => c.product.id === product.id);
                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-40 bg-slate-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 text-sky-300 text-xs font-bold">
                          {product.viscosity}
                        </span>
                        <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-white/90 text-slate-800 text-[11px] font-semibold">
                          {product.volumeLiters} ลิตร
                        </span>
                      </div>
                      <div className="p-4">
                        <div className="text-xs font-semibold text-sky-600">
                          {product.brand} • {BASE_TYPE_LABELS[product.baseType]}
                        </div>
                        <h3 className="font-bold text-slate-900 mt-1">{product.name}</h3>
                        <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                          {product.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 pb-4 flex items-center justify-between">
                      <div>
                        <div className="text-lg font-bold text-slate-900">
                          {formatTHB(product.price)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          คงเหลือ {product.stock} แกลลอน
                        </div>
                      </div>
                      {inCart ? (
                        <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1">
                          <button
                            onClick={() => updateQty(product.id, -1)}
                            className="w-7 h-7 rounded-lg bg-white shadow-xs flex items-center justify-center"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold">
                            {inCart.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(product.id, 1)}
                            className="w-7 h-7 rounded-lg bg-white shadow-xs flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(product)}
                          disabled={product.stock <= 0}
                          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-sky-600 text-white text-xs font-semibold transition disabled:opacity-40"
                        >
                          + เพิ่มลงตะกร้า
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {totalItems > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-40 max-w-3xl mx-auto">
          <button
            onClick={() => setCartOpen(true)}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-2xl px-5 py-3.5 shadow-xl flex items-center justify-between transition"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-sky-400" />
                <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-sky-500 text-[11px] font-bold flex items-center justify-center">
                  {totalItems}
                </span>
              </div>
              <span className="font-semibold text-sm">ดูตะกร้าสินค้า</span>
            </div>
            <div className="font-bold text-base text-sky-300">
              {formatTHB(subtotal)} →
            </div>
          </button>
        </div>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="font-bold text-lg">ตะกร้าสินค้า ({totalItems})</h3>
              <button onClick={() => setCartOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-3">
              {cart.map(({ product, quantity }) => (
                <div key={product.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{product.name}</div>
                    <div className="text-xs text-slate-500">
                      {formatTHB(product.price)} x {quantity}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => updateQty(product.id, -1)}
                      className="w-7 h-7 rounded-lg border flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center text-sm font-bold">{quantity}</span>
                    <button
                      onClick={() => updateQty(product.id, 1)}
                      className="w-7 h-7 rounded-lg border flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>ยอดรวมสินค้า</span>
                <span>{formatTHB(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>ค่าจัดส่ง</span>
                <span>{subtotal >= 1500 ? "ฟรี!" : formatTHB(60)}</span>
              </div>
              <div className="flex justify-between font-bold text-base text-slate-900 pt-1">
                <span>ยอดสุทธิ</span>
                <span className="text-sky-600">
                  {formatTHB(subtotal + (subtotal >= 1500 ? 0 : 60))}
                </span>
              </div>
              <button
                onClick={() => {
                  setCartOpen(false);
                  router.push("/liff/checkout");
                }}
                className="mt-2 w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition"
              >
                ดำเนินการสั่งซื้อ & ชำระเงิน
              </button>
            </div>
          </div>
        </div>
      )}

      {aiOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold">ผู้ช่วย AI แนะนำน้ำมันเครื่อง</h3>
              </div>
              <button onClick={() => setAiOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3 text-sm">
              <div className="bg-slate-100 rounded-2xl p-3.5 text-slate-700">
                สวัสดีครับ! พิมพ์รุ่นรถและเลขไมล์มาได้เลย เช่น{" "}
                <span className="font-semibold">&quot;ขับกระบะ Revo ดีเซล ไมล์ 120,000 กม. ใช้ตัวไหนดี&quot;</span> หรือ{" "}
                <span className="font-semibold">&quot;รถเก๋งไฮบริดไมล์ 20,000 กม.&quot;</span>
              </div>

              {aiReply && (
                <div className="space-y-3">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 whitespace-pre-line text-slate-800">
                    {aiReply.summary}
                  </div>
                  <div className="space-y-2">
                    {aiReply.recommendations.map(({ product }) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200"
                      >
                        <div>
                          <div className="font-bold text-xs text-sky-700">
                            {product.viscosity} • {product.brand}
                          </div>
                          <div className="font-semibold text-sm">{product.name}</div>
                          <div className="text-xs font-bold text-slate-900">
                            {formatTHB(product.price)}
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            addToCart(product);
                            setAiOpen(false);
                            setCartOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold shrink-0"
                        >
                          + ใส่ตะกร้า
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={askAiAdvisor} className="pt-3 border-t flex gap-2">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="พิมพ์ถามรุ่นรถ / เลขไมล์ / ความหนืด..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
