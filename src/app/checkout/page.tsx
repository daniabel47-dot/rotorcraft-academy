"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CheckoutPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/pricing?checkout=true");
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas">
      <div className="text-center p-8">
        <div className="h-10 w-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-xs font-bold text-slate-600 font-mono">Redirecting to Secure Checkout &amp; Plan Selection...</p>
      </div>
    </div>
  );
}
