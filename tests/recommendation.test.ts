import { describe, expect, it } from "vitest";
import type { Product } from "@prisma/client";
import {
  extractCriteriaFromThaiText,
  recommendMotorOil,
  scoreProductsRuleBased,
} from "@/lib/recommendation";

const MOCK_PRODUCTS: Product[] = [
  {
    id: "p1",
    sku: "PTT-0W20-4L",
    brand: "PTT Lubricants",
    name: "Performa Super Synthetic 0W-20 (4 ลิตร)",
    viscosity: "0W-20",
    baseType: "FULL_SYNTHETIC",
    vehicleTypes: "CAR,HYBRID",
    fuelTypes: "GASOLINE,HYBRID_EV",
    minMileage: 0,
    maxMileage: 80000,
    volumeLiters: 4,
    price: 1390,
    stock: 20,
    imageUrl: "",
    description: "",
    highlights: "",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "p2",
    sku: "VAL-D10W30-6L",
    brand: "Valvoline",
    name: "Valvoline Diesel Synthetic 10W-30 (6+1 ลิตร)",
    viscosity: "10W-30",
    baseType: "SEMI_SYNTHETIC",
    vehicleTypes: "PICKUP",
    fuelTypes: "DIESEL",
    minMileage: 50000,
    maxMileage: 250000,
    volumeLiters: 7,
    price: 1290,
    stock: 15,
    imageUrl: "",
    description: "",
    highlights: "",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "p3",
    sku: "MOT-SCOOT-10W30",
    brand: "Motul",
    name: "Motul Scooter Power LE 4T 10W-30 (0.8 ลิตร)",
    viscosity: "10W-30",
    baseType: "FULL_SYNTHETIC",
    vehicleTypes: "MOTORCYCLE",
    fuelTypes: "GASOLINE",
    minMileage: 0,
    maxMileage: 100000,
    volumeLiters: 0.8,
    price: 290,
    stock: 30,
    imageUrl: "",
    description: "",
    highlights: "",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

describe("Motor Oil Recommendation Engine", () => {
  it("recommends diesel pickup oil for PICKUP + DIESEL", () => {
    const res = scoreProductsRuleBased(MOCK_PRODUCTS, {
      vehicleType: "PICKUP",
      fuelType: "DIESEL",
      mileage: 120000,
    });
    expect(res.length).toBe(1);
    expect(res[0].product.sku).toBe("VAL-D10W30-6L");
  });

  it("extracts criteria accurately from Thai queries", () => {
    const c1 = extractCriteriaFromThaiText("ขับกระบะ Revo ดีเซล ไมล์ 130,000 กม.");
    expect(c1.vehicleType).toBe("PICKUP");
    expect(c1.fuelType).toBe("DIESEL");
    expect(c1.mileage).toBe(130000);

    const c2 = extractCriteriaFromThaiText("มอเตอร์ไซค์ PCX ใช้น้ำมันอะไรดี");
    expect(c2.vehicleType).toBe("MOTORCYCLE");
    expect(c2.fuelType).toBe("GASOLINE");
  });

  it("returns hybrid fallback recommendation when GEMINI_API_KEY is unset", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const res = await recommendMotorOil(MOCK_PRODUCTS, {
      query: "รถเก๋งไฮบริดป้ายแดง เบอร์ 0W-20",
    });
    process.env.GEMINI_API_KEY = prevKey;

    expect(res.mode).toBe("AI_FALLBACK");
    expect(res.recommendations[0].product.sku).toBe("PTT-0W20-4L");
  });
});
