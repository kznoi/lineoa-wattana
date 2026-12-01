import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ร้านวัฒนาน้ำมันเครื่อง | LINE OA Motor Oil Store",
  description:
    "ระบบขายน้ำมันเครื่องบน LINE OA พร้อมแนะนำสินค้าตรงรุ่นรถ สั่งซื้อผ่าน LIFF ชำระเงิน PromptPay QR และตรวจสลิปอัตโนมัติ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
