import generatePayload from "promptpay-qr";
import QRCode from "qrcode";

export interface PromptPayQRResult {
  promptPayId: string;
  accountName: string;
  amount: number;
  payload: string;
  qrDataUrl: string;
}

export function getPromptPayConfig() {
  return {
    promptPayId: process.env.PROMPTPAY_ID || "0812345678",
    accountName: process.env.PROMPTPAY_ACCOUNT_NAME || "ร้านวัฒนาน้ำมันเครื่อง",
  };
}

export async function generatePromptPayQR(
  amount: number,
  overrideId?: string
): Promise<PromptPayQRResult> {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("ยอดเงินสำหรับสร้าง QR ต้องมากกว่า 0 บาท");
  }

  const { promptPayId, accountName } = getPromptPayConfig();
  const targetId = (overrideId || promptPayId).replace(/[^0-9]/g, "");
  const roundedAmount = Math.round(amount * 100) / 100;
  const payload = generatePayload(targetId, { amount: roundedAmount });
  const qrDataUrl = await QRCode.toDataURL(payload, {
    width: 360,
    margin: 2,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });

  return {
    promptPayId: targetId,
    accountName,
    amount: roundedAmount,
    payload,
    qrDataUrl,
  };
}
