import { describe, expect, it } from "vitest";
import { generatePromptPayQR } from "@/lib/promptpay";

describe("PromptPay QR Generator", () => {
  it("generates a valid EMVCo PromptPay payload and PNG data URL", async () => {
    const res = await generatePromptPayQR(1450, "0812345678");
    expect(res.amount).toBe(1450);
    expect(res.promptPayId).toBe("0812345678");
    expect(res.payload).toContain("000201");
    expect(res.qrDataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("throws an error for non-positive amount", async () => {
    await expect(generatePromptPayQR(0)).rejects.toThrow();
  });
});
