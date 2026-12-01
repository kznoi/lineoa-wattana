import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recommendMotorOil } from "@/lib/recommendation";

const recommendSchema = z.object({
  vehicleType: z.enum(["CAR", "PICKUP", "MOTORCYCLE", "HYBRID"]).optional(),
  fuelType: z.enum(["GASOLINE", "DIESEL", "HYBRID_EV"]).optional(),
  mileage: z.coerce.number().int().min(0).optional(),
  preferredViscosity: z.string().optional(),
  query: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = recommendSchema.parse(body);
    const products = await prisma.product.findMany({
      where: { isActive: true },
    });
    const result = await recommendMotorOil(products, parsed);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "ไม่สามารถแนะนำสินค้าได้";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
