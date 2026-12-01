import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { notifyOrderStatusChange } from "@/lib/line";

const updateOrderSchema = z.object({
  status: z
    .enum([
      "PENDING_PAYMENT",
      "SLIP_SUBMITTED",
      "PAID",
      "PACKING",
      "SHIPPED",
      "COMPLETED",
      "CANCELLED",
    ])
    .optional(),
  carrier: z.string().optional(),
  trackingNumber: z.string().optional(),
  slipRejectReason: z.string().nullable().optional(),
  notes: z.string().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "ไม่พบคำสั่งซื้อ" }, { status: 404 });
  }

  return NextResponse.json({ order });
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
    const parsed = updateOrderSchema.parse(body);

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบคำสั่งซื้อ" }, { status: 404 });
    }

    const nextStatus =
      parsed.trackingNumber && !parsed.status ? "SHIPPED" : parsed.status;

    const updated = await prisma.order.update({
      where: { id },
      data: {
        ...(nextStatus ? { status: nextStatus } : {}),
        ...(parsed.carrier !== undefined ? { carrier: parsed.carrier } : {}),
        ...(parsed.trackingNumber !== undefined
          ? { trackingNumber: parsed.trackingNumber }
          : {}),
        ...(parsed.slipRejectReason !== undefined
          ? { slipRejectReason: parsed.slipRejectReason }
          : {}),
        ...(parsed.notes !== undefined ? { notes: parsed.notes } : {}),
        ...(nextStatus === "PAID" && !existing.paidAt
          ? { paidAt: new Date(), slipRejectReason: null }
          : {}),
      },
      include: { items: true },
    });

    notifyOrderStatusChange(updated).catch((err) =>
      console.error("[notifyOrderStatusChange error]", err)
    );

    return NextResponse.json({ order: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "อัปเดตออเดอร์ไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
