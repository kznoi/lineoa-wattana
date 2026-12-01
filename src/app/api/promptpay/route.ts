import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generatePromptPayQR } from "@/lib/promptpay";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("orderId");
    const amountParam = searchParams.get("amount");

    let amount = amountParam ? Number(amountParam) : 0;

    if (orderId) {
      const order = await prisma.order.findUnique({ where: { id: orderId } });
      if (!order) {
        return NextResponse.json({ error: "ไม่พบคำสั่งซื้อ" }, { status: 404 });
      }
      amount = order.totalAmount;
    }

    if (!amount || amount <= 0) {
      return NextResponse.json(
        { error: "กรุณาระบุ orderId หรือ amount ที่ถูกต้อง" },
        { status: 400 }
      );
    }

    const qr = await generatePromptPayQR(amount);
    return NextResponse.json(qr);
  } catch (err) {
    const message = err instanceof Error ? err.message : "สร้าง QR PromptPay ไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
