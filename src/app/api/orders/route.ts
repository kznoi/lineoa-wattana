import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { notifyNewOrder } from "@/lib/line";

const createOrderSchema = z.object({
  lineUserId: z.string().optional(),
  displayName: z.string().optional(),
  shippingName: z.string().min(2, "กรุณากรอกชื่อผู้รับ"),
  shippingPhone: z.string().min(9, "กรุณากรอกเบอร์โทรศัพท์ที่ถูกต้อง"),
  shippingAddress: z.string().min(10, "กรุณากรอกที่อยู่จัดส่งให้ครบถ้วน"),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().positive(),
      })
    )
    .min(1, "กรุณาเลือกสินค้าอย่างน้อย 1 รายการ"),
});

function generateOrderNo(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `WTN-${y}${m}${d}-${rand}`;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lineUserId = searchParams.get("lineUserId");
  const status = searchParams.get("status");

  if (!lineUserId) {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const orders = await prisma.order.findMany({
    where: {
      ...(lineUserId ? { lineUserId } : {}),
      ...(status && status !== "ALL" ? { status } : {}),
    },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.parse(body);

    const productIds = parsed.items.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    let subtotal = 0;
    const orderItemsData: {
      productId: string;
      productName: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }[] = [];

    for (const item of parsed.items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return NextResponse.json(
          { error: `ไม่พบสินค้าที่เลือก (${item.productId})` },
          { status: 400 }
        );
      }
      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `สินค้า ${product.name} คงเหลือไม่เพียงพอ (เหลือ ${product.stock} ชิ้น)` },
          { status: 400 }
        );
      }
      const lineTotal = product.price * item.quantity;
      subtotal += lineTotal;
      orderItemsData.push({
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        quantity: item.quantity,
        lineTotal,
      });
    }

    // Free shipping for orders >= 1,500 THB, otherwise 60 THB
    const shippingFee = subtotal >= 1500 ? 0 : 60;
    const totalAmount = subtotal + shippingFee;

    let customerId: string | undefined;
    if (parsed.lineUserId) {
      const customer = await prisma.customer.upsert({
        where: { lineUserId: parsed.lineUserId },
        update: {
          displayName: parsed.displayName || parsed.shippingName,
          phone: parsed.shippingPhone,
          address: parsed.shippingAddress,
        },
        create: {
          lineUserId: parsed.lineUserId,
          displayName: parsed.displayName || parsed.shippingName,
          phone: parsed.shippingPhone,
          address: parsed.shippingAddress,
        },
      });
      customerId = customer.id;
    }

    const order = await prisma.$transaction(async (tx) => {
      for (const item of orderItemsData) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return tx.order.create({
        data: {
          orderNo: generateOrderNo(),
          customerId,
          lineUserId: parsed.lineUserId || null,
          status: "PENDING_PAYMENT",
          subtotal,
          shippingFee,
          totalAmount,
          shippingName: parsed.shippingName,
          shippingPhone: parsed.shippingPhone,
          shippingAddress: parsed.shippingAddress,
          notes: parsed.notes || null,
          items: { create: orderItemsData },
        },
        include: { items: true },
      });
    });

    // Fire-and-forget LINE notification
    notifyNewOrder(order).catch((err) =>
      console.error("[notifyNewOrder error]", err)
    );

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "สร้างคำสั่งซื้อไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
