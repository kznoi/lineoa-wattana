import type { Product } from "@prisma/client";
import { BASE_TYPE_LABELS, type BaseType, type FuelType, type VehicleType } from "./types";

export interface RecommendationCriteria {
  vehicleType?: VehicleType;
  fuelType?: FuelType;
  mileage?: number;
  preferredViscosity?: string;
  query?: string;
}

export interface RecommendedProduct {
  product: Product;
  score: number;
  reasons: string[];
}

export interface RecommendationResponse {
  mode: "RULE_BASED" | "AI_GEMINI" | "AI_FALLBACK";
  summary: string;
  recommendations: RecommendedProduct[];
}

export function scoreProductsRuleBased(
  products: Product[],
  criteria: RecommendationCriteria
): RecommendedProduct[] {
  const activeProducts = products.filter((p) => p.isActive && p.stock > 0);
  const scored: RecommendedProduct[] = [];

  for (const product of activeProducts) {
    let score = 0;
    const reasons: string[] = [];

    const vehicleList = product.vehicleTypes.split(",").map((s) => s.trim().toUpperCase());
    const fuelList = product.fuelTypes.split(",").map((s) => s.trim().toUpperCase());

    if (criteria.vehicleType) {
      if (vehicleList.includes(criteria.vehicleType)) {
        score += 40;
        reasons.push("ตรงกับประเภทรถของคุณ");
      } else {
        // Strong mismatch penalty (e.g. motorcycle vs pickup)
        continue;
      }
    }

    if (criteria.fuelType) {
      if (fuelList.includes(criteria.fuelType)) {
        score += 35;
        reasons.push("รองรับประเภทเชื้อเพลิงของรถ");
      } else {
        continue;
      }
    }

    if (typeof criteria.mileage === "number" && criteria.mileage >= 0) {
      if (criteria.mileage >= product.minMileage && criteria.mileage <= product.maxMileage) {
        score += 20;
        if (criteria.mileage < 50000) {
          reasons.push("ความหนืดเหมาะกับรถไมล์น้อย ช่วยประหยัดน้ำมัน");
        } else if (criteria.mileage >= 100000) {
          reasons.push("ฟิล์มน้ำมันปกป้องเครื่องยนต์ไมล์สูงได้ดี");
        } else {
          reasons.push("เหมาะกับระยะเลขไมล์ปัจจุบัน");
        }
      } else {
        score += 5;
      }
    }

    if (criteria.preferredViscosity) {
      const pref = criteria.preferredViscosity.toUpperCase().trim();
      if (product.viscosity.toUpperCase() === pref) {
        score += 25;
        reasons.push(`ตรงตามเบอร์ความหนืด ${pref}`);
      }
    }

    if (product.baseType === "FULL_SYNTHETIC") {
      score += 8;
      reasons.push("สังเคราะห์แท้ 100% ยืดอายุเปลี่ยนถ่าย");
    } else if (product.baseType === "SEMI_SYNTHETIC") {
      score += 4;
    }

    if (reasons.length === 0) {
      reasons.push(
        `${BASE_TYPE_LABELS[product.baseType as BaseType] || product.baseType} เบอร์ ${product.viscosity}`
      );
    }

    scored.push({ product, score, reasons });
  }

  return scored.sort((a, b) => b.score - a.score || a.product.price - b.product.price);
}

export function extractCriteriaFromThaiText(text: string): RecommendationCriteria {
  const q = text.toLowerCase();
  const criteria: RecommendationCriteria = { query: text };

  // Vehicle detection
  if (/มอไซ|มอเตอร์ไซค์|สกู๊ตเตอร์|scooter|บิ๊กไบค์|bigbike|เวฟ|pcx|nmax|click|4t/i.test(q)) {
    criteria.vehicleType = "MOTORCYCLE";
    criteria.fuelType = "GASOLINE";
  } else if (/ไฮบริด|hybrid|hev|e:hev|prius|corolla cross|camry hybrid/i.test(q)) {
    criteria.vehicleType = "HYBRID";
    criteria.fuelType = "HYBRID_EV";
  } else if (/กระบะ|ดีเซล|คอมมอนเรล|ppv|revo|d-max|dmax|ranger|triton|fortuner|mu-x|ปิกอัพ/i.test(q)) {
    criteria.vehicleType = "PICKUP";
    criteria.fuelType = "DIESEL";
  } else if (/เก๋ง|อีโคคาร์|ecocar|city|vios|yaris|civic|altis|mazda|เบนซิน|แก๊ส|lpg|ngv/i.test(q)) {
    criteria.vehicleType = "CAR";
    criteria.fuelType = "GASOLINE";
  }

  // Fuel override
  if (/ดีเซล|diesel/i.test(q)) {
    criteria.fuelType = "DIESEL";
  } else if (/เบนซิน|gasoline|แก๊สโซฮอล์|lpg|ngv/i.test(q)) {
    criteria.fuelType = "GASOLINE";
  }

  // Viscosity detection (e.g. 0W-20, 5w30, 10w-40)
  const viscMatch = q.match(/\b(0|5|10|15)w[- ]?(20|30|40|50)\b/i);
  if (viscMatch) {
    criteria.preferredViscosity = `${viscMatch[1]}W-${viscMatch[2]}`;
  }

  // Mileage detection (parse explicit numbers first, then keyword fallbacks)
  const kmMatch = q.match(/\b(\d{1,3}),?(\d{3})\s*(กม|โล|km)?\b/i);
  if (kmMatch) {
    criteria.mileage = parseInt(`${kmMatch[1]}${kmMatch[2]}`, 10);
  } else if (/แสน|ไมล์สูง|ไมล์เยอะ|รถเก่า/i.test(q)) {
    criteria.mileage = 130000;
  } else if (/ป้ายแดง|รถใหม่|ไมล์น้อย/i.test(q)) {
    criteria.mileage = 20000;
  }

  return criteria;
}

async function askGeminiAdvisor(
  query: string,
  catalog: Product[],
  fallbackTop: RecommendedProduct[]
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const catalogSummary = catalog
    .filter((p) => p.isActive && p.stock > 0)
    .map(
      (p) =>
        `- [${p.sku}] ${p.name} | ความหนืด ${p.viscosity} | ประเภท ${p.baseType} | รถ: ${p.vehicleTypes} | เชื้อเพลิง: ${p.fuelTypes} | ไมล์ ${p.minMileage}-${p.maxMileage} กม. | ราคา ${p.price} บาท`
    )
    .join("\n");

  const prompt = `คุณคือผู้เชี่ยวชาญแนะนำน้ำมันเครื่องของ "ร้านวัฒนาน้ำมันเครื่อง" บน LINE OA
ตอบเป็นภาษาไทยที่สุภาพ กระชับ เข้าใจง่าย (ไม่เกิน 4-5 บรรทัด) และแนะนำเฉพาะสินค้าที่มีในรายการด้านล่างนี้เท่านั้น:

รายการสินค้าในสต็อก:
${catalogSummary}

คำถามของลูกค้า: "${query}"

แนะนำรุ่นที่เหมาะสมที่สุด 1-3 รุ่น พร้อมเหตุผลสั้นๆ และราคา`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 350 },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof text === "string" && text.trim().length > 0 ? text.trim() : null;
  } catch {
    return fallbackTop.length > 0 ? null : null;
  }
}

export async function recommendMotorOil(
  products: Product[],
  input: RecommendationCriteria
): Promise<RecommendationResponse> {
  const isFreeTextQuery = Boolean(input.query && input.query.trim().length > 0);
  const effectiveCriteria: RecommendationCriteria = isFreeTextQuery
    ? { ...extractCriteriaFromThaiText(input.query!), ...input }
    : input;

  let ranked = scoreProductsRuleBased(products, effectiveCriteria);
  if (ranked.length === 0) {
    // Relax filters if strict match returned empty
    ranked = scoreProductsRuleBased(products, {
      vehicleType: effectiveCriteria.vehicleType,
      preferredViscosity: effectiveCriteria.preferredViscosity,
    });
  }
  if (ranked.length === 0) {
    ranked = scoreProductsRuleBased(products, {});
  }

  const top3 = ranked.slice(0, 3);

  if (isFreeTextQuery) {
    const aiText = await askGeminiAdvisor(input.query!, products, top3);
    if (aiText) {
      return {
        mode: "AI_GEMINI",
        summary: aiText,
        recommendations: top3,
      };
    }

    const names = top3
      .map((r, i) => `${i + 1}. ${r.product.name} (฿${r.product.price.toLocaleString()})`)
      .join("\n");
    return {
      mode: "AI_FALLBACK",
      summary: `จากข้อมูลที่สอบถาม แนะนำน้ำมันเครื่องที่เหมาะกับรถของคุณดังนี้ครับ:\n${names}\nกดเลือกดูรายละเอียดหรือสั่งซื้อจากรายการด้านล่างได้เลยครับ`,
      recommendations: top3,
    };
  }

  const topNames = top3.map((r) => `${r.product.brand} ${r.product.viscosity}`).join(", ");
  return {
    mode: "RULE_BASED",
    summary:
      top3.length > 0
        ? `พบน้ำมันเครื่องที่เหมาะสมกับรถของคุณ ${top3.length} รุ่นแนะนำ ได้แก่ ${topNames}`
        : "ไม่พบสินค้าที่ตรงเงื่อนไขทั้งหมด กรุณาติดต่อแอดมินเพื่อขอคำแนะนำเพิ่มเติมครับ",
    recommendations: top3,
  };
}
