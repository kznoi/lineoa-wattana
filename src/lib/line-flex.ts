import type { Order, OrderItem, Product } from "@prisma/client";
import type { RecommendedProduct } from "./recommendation";
import { BASE_TYPE_LABELS, formatTHB, type BaseType } from "./types";

const APP_URL = () => process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export function buildWelcomeFlex() {
  const baseUrl = APP_URL();
  return {
    type: "flex" as const,
    altText: "ยินดีต้อนรับสู่ ร้านวัฒนาน้ำมันเครื่อง",
    contents: {
      type: "bubble",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#0f172a",
        paddingAll: "20px",
        contents: [
          {
            type: "text",
            text: "WATTANA MOTOR OIL",
            color: "#38bdf8",
            size: "xs",
            weight: "bold",
          },
          {
            type: "text",
            text: "ร้านวัฒนาน้ำมันเครื่อง",
            color: "#ffffff",
            size: "xl",
            weight: "bold",
            margin: "sm",
          },
          {
            type: "text",
            text: "ของแท้ 100% แนะนำตรงรุ่นรถ ส่งไวทั่วไทย",
            color: "#cbd5e1",
            size: "xs",
            margin: "xs",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        contents: [
          {
            type: "text",
            text: "เลือกบริการที่ต้องการ หรือพิมพ์ถามรุ่นรถกับผู้ช่วย AI ได้เลยครับ",
            wrap: true,
            size: "sm",
            color: "#334155",
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#0284c7",
            action: {
              type: "postback",
              label: "แนะนำน้ำมันเครื่องให้ตรงรุ่นรถ",
              data: "action=start_recommend",
              displayText: "แนะนำน้ำมันเครื่อง",
            },
          },
          {
            type: "button",
            style: "secondary",
            action: {
              type: "uri",
              label: "เปิดหน้าร้านสั่งซื้อ (LIFF)",
              uri: `${baseUrl}/liff`,
            },
          },
          {
            type: "button",
            style: "link",
            action: {
              type: "postback",
              label: "เช็คสถานะคำสั่งซื้อ",
              data: "action=check_orders",
              displayText: "เช็คออเดอร์",
            },
          },
        ],
      },
    },
  };
}

export function buildVehicleQuestionMessage() {
  return {
    type: "text" as const,
    text: "ขั้นตอนที่ 1/3: รถของคุณเป็นประเภทใดครับ?",
    quickReply: {
      items: [
        {
          type: "action",
          action: {
            type: "postback",
            label: "รถเก๋ง / SUV",
            data: "action=set_vehicle&value=CAR",
            displayText: "รถเก๋ง / SUV",
          },
        },
        {
          type: "action",
          action: {
            type: "postback",
            label: "รถยนต์ไฮบริด",
            data: "action=set_vehicle&value=HYBRID",
            displayText: "รถยนต์ไฮบริด",
          },
        },
        {
          type: "action",
          action: {
            type: "postback",
            label: "รถกระบะ / PPV",
            data: "action=set_vehicle&value=PICKUP",
            displayText: "รถกระบะ / PPV",
          },
        },
        {
          type: "action",
          action: {
            type: "postback",
            label: "รถมอเตอร์ไซค์",
            data: "action=set_vehicle&value=MOTORCYCLE",
            displayText: "รถมอเตอร์ไซค์",
          },
        },
      ],
    },
  };
}

export function buildFuelQuestionMessage() {
  return {
    type: "text" as const,
    text: "ขั้นตอนที่ 2/3: รถใช้เชื้อเพลิงประเภทใดครับ?",
    quickReply: {
      items: [
        {
          type: "action",
          action: {
            type: "postback",
            label: "เบนซิน / แก๊สโซฮอล์",
            data: "action=set_fuel&value=GASOLINE",
            displayText: "เบนซิน / แก๊สโซฮอล์",
          },
        },
        {
          type: "action",
          action: {
            type: "postback",
            label: "ดีเซล / คอมมอนเรล",
            data: "action=set_fuel&value=DIESEL",
            displayText: "ดีเซล / คอมมอนเรล",
          },
        },
        {
          type: "action",
          action: {
            type: "postback",
            label: "ไฮบริด (Hybrid)",
            data: "action=set_fuel&value=HYBRID_EV",
            displayText: "ไฮบริด (Hybrid)",
          },
        },
      ],
    },
  };
}

export function buildMileageQuestionMessage() {
  return {
    type: "text" as const,
    text: "ขั้นตอนที่ 3/3: เลขไมล์ปัจจุบันของรถประมาณเท่าไรครับ?",
    quickReply: {
      items: [
        {
          type: "action",
          action: {
            type: "postback",
            label: "ไม่เกิน 50,000 กม.",
            data: "action=set_mileage&value=25000",
            displayText: "ไม่เกิน 50,000 กม.",
          },
        },
        {
          type: "action",
          action: {
            type: "postback",
            label: "50,000 - 100,000 กม.",
            data: "action=set_mileage&value=75000",
            displayText: "50,000 - 100,000 กม.",
          },
        },
        {
          type: "action",
          action: {
            type: "postback",
            label: "มากกว่า 100,000 กม.",
            data: "action=set_mileage&value=140000",
            displayText: "มากกว่า 100,000 กม.",
          },
        },
      ],
    },
  };
}

export function buildRecommendationCarousel(items: RecommendedProduct[]) {
  const baseUrl = APP_URL();
  const bubbles = items.slice(0, 5).map(({ product, reasons }) => ({
    type: "bubble",
    size: "kilo",
    hero: {
      type: "image",
      url:
        product.imageUrl ||
        "https://placehold.co/600x400/0f172a/38bdf8?text=Wattana+Oil",
      size: "full",
      aspectRatio: "16:10",
      aspectMode: "cover",
    },
    body: {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: [
        {
          type: "text",
          text: `${product.brand} • ${product.viscosity}`,
          size: "xs",
          color: "#0284c7",
          weight: "bold",
        },
        {
          type: "text",
          text: product.name,
          weight: "bold",
          size: "md",
          wrap: true,
        },
        {
          type: "text",
          text: `${BASE_TYPE_LABELS[product.baseType as BaseType] || product.baseType} • ${product.volumeLiters} ลิตร`,
          size: "xs",
          color: "#64748b",
        },
        {
          type: "text",
          text: formatTHB(product.price),
          size: "xl",
          weight: "bold",
          color: "#0f172a",
          margin: "sm",
        },
        {
          type: "text",
          text: `✓ ${reasons[0] || "เหมาะสำหรับรถของคุณ"}`,
          size: "xs",
          color: "#059669",
          wrap: true,
        },
      ],
    },
    footer: {
      type: "box",
      layout: "vertical",
      contents: [
        {
          type: "button",
          style: "primary",
          color: "#0284c7",
          height: "sm",
          action: {
            type: "uri",
            label: "สั่งซื้อรุ่นนี้",
            uri: `${baseUrl}/liff?add=${product.id}`,
          },
        },
      ],
    },
  }));

  return {
    type: "flex" as const,
    altText: "รายการน้ำมันเครื่องที่แนะนำสำหรับรถของคุณ",
    contents: {
      type: "carousel",
      contents: bubbles,
    },
  };
}

export function buildOrderSummaryFlex(
  order: Order & { items: OrderItem[] },
  title = "ยืนยันคำสั่งซื้อเรียบร้อย"
) {
  const baseUrl = APP_URL();
  const itemRows = order.items.map((item) => ({
    type: "box",
    layout: "horizontal",
    contents: [
      {
        type: "text",
        text: `${item.productName} x${item.quantity}`,
        size: "xs",
        color: "#334155",
        flex: 3,
        wrap: true,
      },
      {
        type: "text",
        text: formatTHB(item.lineTotal),
        size: "xs",
        color: "#0f172a",
        align: "end",
        flex: 1,
      },
    ],
  }));

  return {
    type: "flex" as const,
    altText: `${title} #${order.orderNo}`,
    contents: {
      type: "bubble",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#0284c7",
        paddingAll: "16px",
        contents: [
          { type: "text", text: title, color: "#ffffff", weight: "bold", size: "md" },
          {
            type: "text",
            text: `เลขที่ออเดอร์: ${order.orderNo}`,
            color: "#e0f2fe",
            size: "xs",
            margin: "xs",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [
          ...itemRows,
          { type: "separator", margin: "md" },
          {
            type: "box",
            layout: "horizontal",
            margin: "sm",
            contents: [
              { type: "text", text: "ยอดชำระสุทธิ", weight: "bold", size: "sm" },
              {
                type: "text",
                text: formatTHB(order.totalAmount),
                weight: "bold",
                size: "md",
                color: "#0284c7",
                align: "end",
              },
            ],
          },
          {
            type: "text",
            text: `ผู้รับ: ${order.shippingName} (${order.shippingPhone})`,
            size: "xs",
            color: "#64748b",
            margin: "md",
            wrap: true,
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#059669",
            action: {
              type: "uri",
              label: "ดู QR ชำระเงิน / แนบสลิป",
              uri: `${baseUrl}/liff/orders/${order.id}`,
            },
          },
        ],
      },
    },
  };
}

export function buildAdminOrderAlertFlex(
  order: Order & { items: OrderItem[] },
  eventLabel: string
) {
  const baseUrl = APP_URL();
  return {
    type: "flex" as const,
    altText: `[Admin] ${eventLabel} #${order.orderNo}`,
    contents: {
      type: "bubble",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#0f172a",
        paddingAll: "14px",
        contents: [
          { type: "text", text: `🔔 ${eventLabel}`, color: "#38bdf8", weight: "bold", size: "sm" },
          { type: "text", text: order.orderNo, color: "#ffffff", weight: "bold", size: "lg" },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        contents: [
          { type: "text", text: `ลูกค้า: ${order.shippingName}`, size: "sm" },
          { type: "text", text: `โทร: ${order.shippingPhone}`, size: "sm" },
          {
            type: "text",
            text: `ยอดรวม: ${formatTHB(order.totalAmount)} (${order.items.length} รายการ)`,
            size: "sm",
            weight: "bold",
            color: "#0284c7",
          },
          {
            type: "text",
            text: `สถานะ: ${order.status}`,
            size: "xs",
            color: "#64748b",
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#0f172a",
            height: "sm",
            action: {
              type: "uri",
              label: "จัดการออเดอร์ใน Admin",
              uri: `${baseUrl}/admin/orders`,
            },
          },
        ],
      },
    },
  };
}

export type ProductPreview = Pick<Product, "id" | "name" | "brand" | "viscosity" | "price">;
