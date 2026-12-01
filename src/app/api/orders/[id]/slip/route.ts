import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { verifyPaymentSlip } from "@/lib/slip-verify";
import { notifySlipSubmitted } from "@/lib/line";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "ไม่พบคำสั่งซื้อ" }, { status: 404 });
    }

    const formData = await req.formData();
    const file = formData.get("slip");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "กรุณาแนบไฟล์รูปภาพสลิปโอนเงิน" },
        { status: 400 }
      );
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WEBP เท่านั้น" },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "ขนาดไฟล์รูปภาพต้องไม่เกิน 5MB" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const filename = `slip-${order.orderNo}-${Date.now()}.${ext}`;
    let slipImageUrl: string;

    if (process.env.VERCEL) {
      slipImageUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
    } else {
      try {
        const uploadDir = path.join(process.cwd(), "public", "uploads", "slips");
        await mkdir(uploadDir, { recursive: true });
        await writeFile(path.join(uploadDir, filename), buffer);
        slipImageUrl = `/uploads/slips/${filename}`;
      } catch {
        slipImageUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
      }
    }

    // Gather existing slip refs to prevent reuse
    const existingRefs = (
      await prisma.order.findMany({
        where: { slipTransRef: { not: null } },
        select: { slipTransRef: true },
      })
    )
      .map((o) => o.slipTransRef)
      .filter((r): r is string => Boolean(r));

    const verification = await verifyPaymentSlip({
      orderId: order.id,
      expectedAmount: order.totalAmount,
      imageBuffer: buffer,
      filename,
      existingTransRefs: existingRefs,
    });

    const nextStatus =
      verification.status === "PAID"
        ? "PAID"
        : verification.status === "REJECTED"
          ? "PENDING_PAYMENT"
          : "SLIP_SUBMITTED";

    const updated = await prisma.order.update({
      where: { id: order.id },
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

    notifySlipSubmitted(updated, verification.status === "PAID").catch((err) =>
      console.error("[notifySlipSubmitted error]", err)
    );

    return NextResponse.json({
      order: updated,
      verification,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "อัปโหลดสลิปไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
