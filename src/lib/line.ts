import crypto from "crypto";
import type { Order, OrderItem } from "@prisma/client";
import { buildAdminOrderAlertFlex, buildOrderSummaryFlex } from "./line-flex";
import { formatTHB } from "./types";

const LINE_API_BASE = "https://api.line.me/v2/bot";

export function isLineConfigured(): boolean {
  return Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN);
}

export function verifyLineSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.LINE_CHANNEL_SECRET;
  if (!secret) {
    // Allow local dev / simulator calls when secret is not configured
    return true;
  }
  if (!signature) return false;
  const hash = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("base64");
  return hash === signature;
}

export async function replyLineMessage(replyToken: string, messages: unknown[]) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token || !replyToken) {
    console.log("[LINE Mock Reply]", JSON.stringify(messages).slice(0, 300));
    return { mocked: true };
  }

  const res = await fetch(`${LINE_API_BASE}/message/reply`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ replyToken, messages }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("[LINE Reply Error]", res.status, errText);
  }
  return { ok: res.ok };
}

export async function pushLineMessage(to: string, messages: unknown[]) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token || !to) {
    console.log(`[LINE Mock Push -> ${to || "UNSET"}]`, JSON.stringify(messages).slice(0, 300));
    return { mocked: true };
  }

  const res = await fetch(`${LINE_API_BASE}/message/push`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ to, messages }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("[LINE Push Error]", res.status, errText);
  }
  return { ok: res.ok };
}

export async function downloadLineContent(messageId: string): Promise<Buffer | null> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) return null;

  const res = await fetch(
    `https://api-data.line.me/v2/bot/message/${messageId}/content`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) return null;
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function notifyNewOrder(order: Order & { items: OrderItem[] }) {
  const adminGroupId = process.env.LINE_ADMIN_GROUP_ID;
  if (adminGroupId) {
    await pushLineMessage(adminGroupId, [
      buildAdminOrderAlertFlex(order, "มีคำสั่งซื้อใหม่!"),
    ]);
  }
  if (order.lineUserId) {
    await pushLineMessage(order.lineUserId, [
      buildOrderSummaryFlex(order, "ได้รับคำสั่งซื้อแล้ว"),
    ]);
  }
}

export async function notifySlipSubmitted(
  order: Order & { items: OrderItem[] },
  autoPaid: boolean
) {
  const adminGroupId = process.env.LINE_ADMIN_GROUP_ID;
  if (adminGroupId) {
    await pushLineMessage(adminGroupId, [
      buildAdminOrderAlertFlex(
        order,
        autoPaid ? "ตรวจสลิปอัตโนมัติผ่านแล้ว (PAID)" : "ลูกค้าส่งสลิปใหม่ รอตรวจสอบ"
      ),
    ]);
  }
  if (order.lineUserId && autoPaid) {
    await pushLineMessage(order.lineUserId, [
      {
        type: "text",
        text: `✅ ยืนยันยอดชำระเงินออเดอร์ #${order.orderNo} (${formatTHB(order.totalAmount)}) เรียบร้อยแล้วครับ ร้านกำลังเตรียมจัดส่งสินค้าให้ครับ`,
      },
    ]);
  }
}

export async function notifyOrderStatusChange(
  order: Order & { items: OrderItem[] }
) {
  if (!order.lineUserId) return;

  if (order.status === "PAID") {
    await pushLineMessage(order.lineUserId, [
      {
        type: "text",
        text: `✅ แอดมินยืนยันการชำระเงินออเดอร์ #${order.orderNo} (${formatTHB(order.totalAmount)}) เรียบร้อยแล้วครับ กำลังเตรียมแพ็คสินค้าครับ`,
      },
    ]);
  } else if (order.status === "SHIPPED") {
    const trackInfo = order.trackingNumber
      ? `\nขนส่ง: ${order.carrier || "ขนส่งเอกชน"}\nเลขพัสดุ: ${order.trackingNumber}`
      : "";
    await pushLineMessage(order.lineUserId, [
      {
        type: "text",
        text: `📦 จัดส่งสินค้าออเดอร์ #${order.orderNo} เรียบร้อยแล้วครับ!${trackInfo}\nขอบคุณที่อุดหนุนร้านวัฒนาน้ำมันเครื่องครับ`,
      },
    ]);
  } else if (order.status === "PENDING_PAYMENT" && order.slipRejectReason) {
    await pushLineMessage(order.lineUserId, [
      {
        type: "text",
        text: `⚠️ สลิปออเดอร์ #${order.orderNo} ไม่ผ่านการตรวจสอบ: ${order.slipRejectReason}\nกรุณาส่งสลิปใหม่อีกครั้งครับ`,
      },
    ]);
  }
}
