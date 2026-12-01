import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";

const updateProductSchema = z.object({
  sku: z.string().min(2).optional(),
  brand: z.string().min(1).optional(),
  name: z.string().min(2).optional(),
  viscosity: z.string().min(2).optional(),
  baseType: z.enum(["FULL_SYNTHETIC", "SEMI_SYNTHETIC", "MINERAL"]).optional(),
  vehicleTypes: z.string().min(2).optional(),
  fuelTypes: z.string().min(2).optional(),
  minMileage: z.coerce.number().int().min(0).optional(),
  maxMileage: z.coerce.number().int().min(0).optional(),
  volumeLiters: z.coerce.number().positive().optional(),
  price: z.coerce.number().int().positive().optional(),
  stock: z.coerce.number().int().min(0).optional(),
  imageUrl: z.string().optional(),
  description: z.string().optional(),
  highlights: z.string().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) {
    return NextResponse.json({ error: "ไม่พบสินค้า" }, { status: 404 });
  }
  return NextResponse.json({ product });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateProductSchema.parse(body);
    const product = await prisma.product.update({
      where: { id },
      data: parsed,
    });
    return NextResponse.json({ product });
  } catch (err) {
    const message = err instanceof Error ? err.message : "อัปเดตสินค้าไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const orderItemCount = await prisma.orderItem.count({
      where: { productId: id },
    });

    if (orderItemCount > 0) {
      await prisma.product.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        ok: true,
        archived: true,
        message: "สินค้านี้มีประวัติคำสั่งซื้ออยู่ จึงเปลี่ยนเป็นสถานะปิดขายแทนการลบถาวร",
      });
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true, archived: false });
  } catch {
    return NextResponse.json({ error: "ไม่พบสินค้าหรือลบไม่สำเร็จ" }, { status: 404 });
  }
}
