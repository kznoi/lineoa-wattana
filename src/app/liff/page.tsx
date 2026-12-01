import { Suspense } from "react";
import { LiffStoreClient } from "@/components/LiffStoreClient";

export default function LiffStorePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-500">
          กำลังเปิดหน้าร้าน LINE LIFF...
        </div>
      }
    >
      <LiffStoreClient />
    </Suspense>
  );
}
