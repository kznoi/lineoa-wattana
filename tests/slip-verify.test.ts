import { describe, expect, it } from "vitest";
import { verifyPaymentSlip } from "@/lib/slip-verify";

describe("Slip Verification Service", () => {
  it("returns SLIP_SUBMITTED in manual mode", async () => {
    const prev = process.env.SLIP_VERIFY_PROVIDER;
    process.env.SLIP_VERIFY_PROVIDER = "manual";

    const res = await verifyPaymentSlip({
      orderId: "ord-1",
      expectedAmount: 1500,
      imageBuffer: Buffer.from("fake-image"),
      filename: "slip.jpg",
    });

    process.env.SLIP_VERIFY_PROVIDER = prev;
    expect(res.provider).toBe("manual");
    expect(res.status).toBe("SLIP_SUBMITTED");
    expect(res.autoVerified).toBe(false);
  });
});
