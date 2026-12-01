"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Droplets,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingCart,
  MessageCircle,
} from "lucide-react";

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
  };

  const links = [
    { href: "/admin", label: "ภาพรวม", icon: LayoutDashboard },
    { href: "/admin/orders", label: "คำสั่งซื้อ & สลิป", icon: ShoppingCart },
    { href: "/admin/products", label: "จัดการสินค้า", icon: Package },
  ];

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <Droplets className="w-5 h-5 text-sky-400" />
            <span>วัฒนาน้ำมันเครื่อง Admin</span>
          </Link>
          <nav className="flex items-center gap-1">
            {links.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? "bg-sky-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Link
            href="/simulator"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Simulator
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-300"
          >
            <LogOut className="w-3.5 h-3.5" /> ออกจากระบบ
          </button>
        </div>
      </div>
    </header>
  );
}
