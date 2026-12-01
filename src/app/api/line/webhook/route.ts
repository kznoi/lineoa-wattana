import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { recommendMotorOil } from "@/lib/recommendation";
import { verifyPaymentSlip } from "@/lib/slip-verify";
import {
  downloadLineContent,
  notifySlipSubmitted,
  replyLineMessage,
  verifyLineSignature,
} from "@/lib/line";
import {
  buildFuelQuestionMessage,
  buildMileageQuestionMessage,
  buildOrderSummaryFlex,
  buildRecommendationCarousel,
  buildVehicleQuestionMessage,
  buildWelcomeFlex,
} from "@/lib/line-flex";
import type { FuelType, VehicleType } from "@/lib/types";

interface LineWebhookEvent {
  type: string;
  replyToken?: string;
  source?: {
    userId?: string;
    groupId?: string;
  };
  message?: {
    id: string;
    type: string;
    text?: string;
  };
  postback?: {
    data: string;
  };
}

async function handleEvent(event: LineWebhookEvent): Promise<unknown[]> {
  const userId = event.source?.userId || "simulator-user";

  if (event.type === "follow") {
    return [buildWelcomeFlex()];
  }

  if (event.type === "postback" && event.postback?.data) {
    const params = new URLSearchParams(event.postback.data);
    const action = params.get("action");
    const value = params.get("value");

    if (action === "start_recommend") {
      await prisma.chatSession.upsert({
        where: { lineUserId: userId },
        update: { step: "ASK_VEHICLE", vehicleType: null, fuelType: null, mileageRange: null },
        create: { lineUserId: userId, step: "ASK_VEHICLE" },
      });
      return [buildVehicleQuestionMessage()];
    }

    if (action === "set_vehicle" && value) {
      const vehicleType = value as VehicleType;
      // Motorcycle is always gasoline -> skip fuel step
      if (vehicleType === "MOTORCYCLE") {
        await prisma.chatSession.upsert({
          where: { lineUserId: userId },
          update: { step: "ASK_MILEAGE", vehicleType, fuelType: "GASOLINE" },
          create: { lineUserId: userId, step: "ASK_MILEAGE", vehicleType, fuelType: "GASOLINE" },
        });
        return [buildMileageQuestionMessage()];
      }
      if (vehicleType === "HYBRID") {
        await prisma.chatSession.upsert({
          where: { lineUserId: userId },
          update: { step: "ASK_MILEAGE", vehicleType, fuelType: "HYBRID_EV" },
          create: { lineUserId: userId, step: "ASK_MILEAGE", vehicleType, fuelType: "HYBRID_EV" },
        });
        return [buildMileageQuestionMessage()];
      }

      await prisma.chatSession.upsert({
        where: { lineUserId: userId },
        update: { step: "ASK_FUEL", vehicleType },
        create: { lineUserId: userId, step: "ASK_FUEL", vehicleType },
      });
      return [buildFuelQuestionMessage()];
    }

    if (action === "set_fuel" && value) {
      await prisma.chatSession.upsert({
        where: { lineUserId: userId },
        update: { step: "ASK_MILEAGE", fuelType: value },
        create: { lineUserId: userId, step: "ASK_MILEAGE", fuelType: value },
      });
      return [buildMileageQuestionMessage()];
    }

    if (action === "set_mileage" && value) {
      const session = await prisma.chatSession.findUnique({
        where: { lineUserId: userId },
      });
      const mileage = parseInt(value, 10) || 50000;

      const products = await prisma.product.findMany({ where: { isActive: true } });
      const result = await recommendMotorOil(products, {
        vehicleType: (session?.vehicleType as VehicleType) || undefined,
        fuelType: (session?.fuelType as FuelType) || undefined,
        mileage,
      });

      await prisma.chatSession.upsert({
        where: { lineUserId: userId },
        update: { step: "IDLE", mileageRange: value },
        create: { lineUserId: userId, step: "IDLE", mileageRange: value },
      });

      const msgs: unknown[] = [{ type: "text", text: result.summary }];
      if (result.recommendations.length > 0) {
        msgs.push(buildRecommendationCarousel(result.recommendations));
      }
      return msgs;
    }

    if (action === "check_orders") {
      const orders = await prisma.order.findMany({
        where: { lineUserId: userId },
        include: { items: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      });
      if (orders.length === 0) {
        return [
          {
            type: "text",
            text: "ยังไม่มีประวัติคำสั่งซื้อในบัญชีนี้ครับ สามารถกดเปิดหน้าร้านเพื่อเลือกซื้อน้ำมันเครื่องได้เลยครับ",
          },
        ];
      }
      return [buildOrderSummaryFlex(orders[0], "สถานะคำสั่งซื้อล่าสุด")];
    }
  }

  if (event.type === "message" && event.message?.type === "text") {
    const text = (event.message.text || "").trim();

    if (/^(เมนู|สวัสดี|hi|hello|menu|เริ่ม)$/i.test(text)) {
      return [buildWelcomeFlex()];
    }
    if (/^(แนะนำน้ำมันเครื่อง|แนะนำสินค้า|หาน้ำมันเครื่อง)$/i.test(text)) {
      await prisma.chatSession.upsert({
        where: { lineUserId: userId },
        update: { step: "ASK_VEHICLE", vehicleType: null, fuelType: null },
        create: { lineUserId: userId, step: "ASK_VEHICLE" },
      });
      return [buildVehicleQuestionMessage()];
    }
    if (/^(เช็คออเดอร์|สถานะ|ติดตามพัสดุ|ออเดอร์)$/i.test(text)) {
      const latest = await prisma.order.findFirst({
        where: { lineUserId: userId },
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });
      if (!latest) {
        return [{ type: "text", text: "ยังไม่มีคำสั่งซื้อล่าสุดในระบบครับ" }];
      }
      return [buildOrderSummaryFlex(latest, "คำสั่งซื้อล่าสุดของคุณ")];
    }

    // Hybrid AI / smart Thai advisor
    const products = await prisma.product.findMany({ where: { isActive: true } });
    const result = await recommendMotorOil(products, { query: text });
    const msgs: unknown[] = [{ type: "text", text: result.summary }];
    if (result.recommendations.length > 0) {
      msgs.push(buildRecommendationCarousel(result.recommendations));
    }
    return msgs;
  }

  if (event.type === "message" && event.message?.type === "image") {
    const pendingOrder = await prisma.order.findFirst({
      where: { lineUserId: userId, status: "PENDING_PAYMENT" },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });

    if (!pendingOrder) {
      return [
        {
          type: "text",
          text: "ได้รับรูปภาพแล้วครับ แต่ไม่พบออเดอร์ที่รอชำระเงินในบัญชีนี้ หากต้องการสั่งซื้อสามารถกดเปิดหน้าร้านได้เลยครับ",
        },
      ];
    }

    const buffer = await downloadLineContent(event.message.id);
    if (!buffer) {
      return [
        {
          type: "text",
          text: `พบออเดอร์ #${pendingOrder.orderNo} รอชำระเงิน กรุณาอัปโหลดสลิปผ่านลิงก์หน้าคำสั่งซื้อใน LIFF ได้เลยครับ`,
        },
      ];
    }

    const filename = `slip-${pendingOrder.orderNo}-${Date.now()}.jpg`;
    let slipImageUrl: string;
    if (process.env.VERCEL) {
      slipImageUrl = `data:image/jpeg;base64,${buffer.toString("base64")}`;
    } else {
      try {
        const uploadDir = path.join(process.cwd(), "public", "uploads", "slips");
        await mkdir(uploadDir, { recursive: true });
        await writeFile(path.join(uploadDir, filename), buffer);
        slipImageUrl = `/uploads/slips/${filename}`;
      } catch {
        slipImageUrl = `data:image/jpeg;base64,${buffer.toString("base64")}`;
      }
    }

    const verification = await verifyPaymentSlip({
      orderId: pendingOrder.id,
      expectedAmount: pendingOrder.totalAmount,
      imageBuffer: buffer,
      filename,
    });

    const nextStatus =
      verification.status === "PAID"
        ? "PAID"
        : verification.status === "REJECTED"
          ? "PENDING_PAYMENT"
          : "SLIP_SUBMITTED";

    const updated = await prisma.order.update({
      where: { id: pendingOrder.id },
      data: {
        slipImageUrl,
        slipTransRef: verification.transRef || null,
        slipVerifiedAuto: verification.autoVerified,
        slipRejectReason:
          verification.status === "REJECTED" ? verification.message : null,
        status: nextStatus,
        ...(verification.status === "PAID" ? { paidAt: new Date() } : {}),
      },
      include: { items: true },
    });

    await notifySlipSubmitted(updated, verification.status === "PAID");
    return [{ type: "text", text: verification.message }];
  }

  return [buildWelcomeFlex()];
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-line-signature");
    const isSimulator = req.headers.get("x-simulator") === "true";

    if (!isSimulator && !verifyLineSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const body = JSON.parse(rawBody);
    const events: LineWebhookEvent[] = Array.isArray(body.events) ? body.events : [];
    const responses: unknown[][] = [];

    for (const event of events) {
      const messages = await handleEvent(event);
      responses.push(messages);
      if (!isSimulator && event.replyToken && messages.length > 0) {
        await replyLineMessage(event.replyToken, messages);
      }
    }

    return NextResponse.json({ ok: true, responses });
  } catch (err) {
    console.error("[LINE Webhook Error]", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
