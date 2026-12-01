export type VehicleType = "CAR" | "PICKUP" | "MOTORCYCLE" | "HYBRID";
export type FuelType = "GASOLINE" | "DIESEL" | "HYBRID_EV";
export type BaseType = "FULL_SYNTHETIC" | "SEMI_SYNTHETIC" | "MINERAL";
export type OrderStatus =
  | "PENDING_PAYMENT"
  | "SLIP_SUBMITTED"
  | "PAID"
  | "PACKING"
  | "SHIPPED"
  | "COMPLETED"
  | "CANCELLED";

export const VEHICLE_LABELS: Record<VehicleType, string> = {
  CAR: "รถเก๋ง / SUV",
  HYBRID: "รถยนต์ไฮบริด (Hybrid)",
  PICKUP: "รถกระบะ / PPV",
  MOTORCYCLE: "รถมอเตอร์ไซค์",
};

export const FUEL_LABELS: Record<FuelType, string> = {
  GASOLINE: "เบนซิน / แก๊สโซฮอล์ / LPG",
  DIESEL: "ดีเซล / คอมมอนเรล",
  HYBRID_EV: "ไฮบริด (Hybrid)",
};

export const BASE_TYPE_LABELS: Record<BaseType, string> = {
  FULL_SYNTHETIC: "สังเคราะห์แท้ 100%",
  SEMI_SYNTHETIC: "กึ่งสังเคราะห์",
  MINERAL: "น้ำมันแร่",
};

export const ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { label: string; color: string }
> = {
  PENDING_PAYMENT: { label: "รอชำระเงิน", color: "bg-amber-100 text-amber-800" },
  SLIP_SUBMITTED: { label: "รอตรวจสลิป", color: "bg-blue-100 text-blue-800" },
  PAID: { label: "ชำระเงินแล้ว", color: "bg-emerald-100 text-emerald-800" },
  PACKING: { label: "กำลังแพ็คสินค้า", color: "bg-indigo-100 text-indigo-800" },
  SHIPPED: { label: "จัดส่งแล้ว", color: "bg-purple-100 text-purple-800" },
  COMPLETED: { label: "สำเร็จ", color: "bg-green-100 text-green-800" },
  CANCELLED: { label: "ยกเลิก", color: "bg-red-100 text-red-800" },
};

export function formatTHB(amount: number): string {
  return `฿${amount.toLocaleString("th-TH")}`;
}
