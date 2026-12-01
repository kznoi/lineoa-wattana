export interface SlipVerificationInput {
  orderId: string;
  expectedAmount: number;
  imageBuffer: Buffer;
  filename: string;
  existingTransRefs?: string[];
}

export interface SlipVerificationResult {
  provider: "manual" | "slipok" | "easyslip";
  autoVerified: boolean;
  status: "PAID" | "SLIP_SUBMITTED" | "REJECTED";
  transRef?: string;
  verifiedAmount?: number;
  message: string;
}

export async function verifyPaymentSlip(
  input: SlipVerificationInput
): Promise<SlipVerificationResult> {
  const provider = (process.env.SLIP_VERIFY_PROVIDER || "manual").toLowerCase() as
    | "manual"
    | "slipok"
    | "easyslip";

  if (provider === "slipok" && process.env.SLIPOK_BRANCH_ID && process.env.SLIPOK_API_KEY) {
    return verifyWithSlipOK(input);
  }

  if (provider === "easyslip" && process.env.EASYSLIP_API_KEY) {
    return verifyWithEasySlip(input);
  }

  return {
    provider: "manual",
    autoVerified: false,
    status: "SLIP_SUBMITTED",
    message: "ได้รับสลิปเรียบร้อยแล้ว อยู่ระหว่างให้แอดมินตรวจสอบยอดชำระครับ",
  };
}

function checkAmountAndDuplicate(
  verifiedAmount: number,
  expectedAmount: number,
  transRef: string | undefined,
  existingTransRefs: string[] | undefined,
  provider: "slipok" | "easyslip"
): SlipVerificationResult {
  if (transRef && existingTransRefs?.includes(transRef)) {
    return {
      provider,
      autoVerified: false,
      status: "REJECTED",
      transRef,
      verifiedAmount,
      message: "สลิปนี้ถูกใช้งานไปแล้วในระบบ กรุณาตรวจสอบอีกครั้ง",
    };
  }

  if (Math.abs(verifiedAmount - expectedAmount) > 0.01) {
    return {
      provider,
      autoVerified: false,
      status: "REJECTED",
      transRef,
      verifiedAmount,
      message: `ยอดโอนในสลิป (฿${verifiedAmount.toLocaleString()}) ไม่ตรงกับยอดสั่งซื้อ (฿${expectedAmount.toLocaleString()})`,
    };
  }

  return {
    provider,
    autoVerified: true,
    status: "PAID",
    transRef,
    verifiedAmount,
    message: "ตรวจสอบสลิปอัตโนมัติสำเร็จ ยืนยันการชำระเงินเรียบร้อยแล้วครับ",
  };
}

async function verifyWithSlipOK(
  input: SlipVerificationInput
): Promise<SlipVerificationResult> {
  try {
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(input.imageBuffer)], { type: "image/jpeg" });
    formData.append("files", blob, input.filename);
    formData.append("log", "true");
    formData.append("amount", String(input.expectedAmount));

    const url = `https://api.slipok.com/api/line/apikey/${process.env.SLIPOK_BRANCH_ID}`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "x-authorization": process.env.SLIPOK_API_KEY!,
      },
      body: formData,
    });

    const json = await res.json();
    if (!res.ok || !json?.success) {
      return {
        provider: "slipok",
        autoVerified: false,
        status: "SLIP_SUBMITTED",
        message:
          json?.message ||
          "ไม่สามารถตรวจสลิปอัตโนมัติได้ ระบบส่งให้แอดมินตรวจสอบแทนแล้วครับ",
      };
    }

    const amount = Number(json.data?.amount ?? 0);
    const transRef = json.data?.transRef as string | undefined;
    return checkAmountAndDuplicate(
      amount,
      input.expectedAmount,
      transRef,
      input.existingTransRefs,
      "slipok"
    );
  } catch {
    return {
      provider: "slipok",
      autoVerified: false,
      status: "SLIP_SUBMITTED",
      message: "ระบบตรวจสลิปอัตโนมัติขัดข้องชั่วคราว ส่งให้แอดมินตรวจสอบแทนแล้วครับ",
    };
  }
}

async function verifyWithEasySlip(
  input: SlipVerificationInput
): Promise<SlipVerificationResult> {
  try {
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(input.imageBuffer)], { type: "image/jpeg" });
    formData.append("file", blob, input.filename);

    const res = await fetch("https://developer.easyslip.com/api/v1/verify", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.EASYSLIP_API_KEY}`,
      },
      body: formData,
    });

    const json = await res.json();
    if (!res.ok || json?.status !== 200) {
      return {
        provider: "easyslip",
        autoVerified: false,
        status: "SLIP_SUBMITTED",
        message: "ไม่สามารถตรวจสลิปอัตโนมัติได้ ระบบส่งให้แอดมินตรวจสอบแทนแล้วครับ",
      };
    }

    const amount = Number(json.data?.amount?.amount ?? 0);
    const transRef = json.data?.transRef as string | undefined;
    return checkAmountAndDuplicate(
      amount,
      input.expectedAmount,
      transRef,
      input.existingTransRefs,
      "easyslip"
    );
  } catch {
    return {
      provider: "easyslip",
      autoVerified: false,
      status: "SLIP_SUBMITTED",
      message: "ระบบตรวจสลิปอัตโนมัติขัดข้องชั่วคราว ส่งให้แอดมินตรวจสอบแทนแล้วครับ",
    };
  }
}
