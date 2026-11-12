"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { CheckCircle2, ShieldCheck, Zap, Lock, CreditCard, Sparkles } from "lucide-react";

export default function PricingPage() {
  const [selectedCurrency, setSelectedCurrency] = useState<"ZAR" | "USD">("ZAR");
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  const plans = [
    {
      id: "pass_6m",
      title: "6-Month Student Access Pass",
      tagline: "Ideal for full-time PPL(H) flight training blocks.",
      priceZAR: "R 1,450",
      priceUSD: "$79",
      billing: "Single one-time payment • 180 Days Full Access",
      features: [
        "All 8 SACAA PPL(H) ground school subjects",
        "Unlimited Practice Mode with option rationales",
        "Timed SACAA Exam Simulator (75% pass standard)",
        "Weak Area Auto-Drill targeting sub-topics < 75%",
        "Closed RAG AI Ground Tutor assistant",
        "Detailed subject readiness score meters",
        "Instant access provisioning",
      ],
      ctaText: "Get 6-Month Pass",
      popular: true,
    },
    {
      id: "pass_12m",
      title: "12-Month Extended Pass",
      tagline: "Designed for part-time pilots balancing ground theory & flying.",
      priceZAR: "R 2,250",
      priceUSD: "$120",
      billing: "Single one-time payment • 365 Days Full Access",
      features: [
        "Everything in the 6-Month Pass",
        "Extended 1-Year access guarantee",
        "Free syllabus updates for regulatory CAR changes",
        "Priority AI vector search grounding queue",
        "Downloadable revision summary sheets",
        "Seamless transfer to ATO tracking account",
      ],
      ctaText: "Get 12-Month Pass",
      popular: false,
    },
  ];

  const handleSimulateCheckout = (planName: string) => {
    setCheckoutNotice(`Simulated Gateway Activated: Provisioning 180-day access pass via PayFast (ZAR). Redirecting to student dashboard...`);
    setTimeout(() => {
      window.location.href = "/student/dashboard";
    }, 1500);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-100 text-cyan-800 text-xs font-semibold mb-3">
            <Zap className="w-3.5 h-3.5 text-cyan-600" />
            <span>Transparent, One-Time Access Passes</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-indigo-950 tracking-tight">
            Invest in First-Time SACAA Exam Passes
          </h1>
          <p className="mt-2 text-slate-600 text-sm">
            No recurring monthly traps. Choose a fixed 6-month or 12-month pass designed to see you completely through your SACAA PPL(H) theoretical exams.
          </p>

          {/* Currency Toggle */}
          <div className="mt-6 inline-flex rounded-xl p-1 bg-slate-200/80 border border-slate-300 text-xs font-bold font-mono">
            <button
              onClick={() => setSelectedCurrency("ZAR")}
              className={`px-4 py-1.5 rounded-lg transition-all ${
                selectedCurrency === "ZAR" ? "bg-white text-indigo-950 shadow-xs" : "text-slate-600"
              }`}
            >
              ZAR (South Africa)
            </button>
            <button
              onClick={() => setSelectedCurrency("USD")}
              className={`px-4 py-1.5 rounded-lg transition-all ${
                selectedCurrency === "USD" ? "bg-white text-indigo-950 shadow-xs" : "text-slate-600"
              }`}
            >
              USD (International)
            </button>
          </div>
        </div>

        {/* Notice alert */}
        {checkoutNotice && (
          <div className="mb-6 p-4 rounded-xl bg-cyan-50 border border-cyan-400 text-cyan-900 text-xs font-semibold text-center animate-pulse">
            {checkoutNotice}
          </div>
        )}

        {/* Plans Grid */}
        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {plans.map((p) => {
            const price = selectedCurrency === "ZAR" ? p.priceZAR : p.priceUSD;
            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl p-8 border flex flex-col justify-between ${
                  p.popular ? "border-cyan-500 shadow-lg ring-2 ring-cyan-500/20" : "border-canvas-border shadow-card"
                }`}
              >
                <div>
                  {p.popular && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-cyan-500 text-indigo-950 font-mono text-[10px] font-bold uppercase tracking-wider mb-3">
                      Recommended For PPL(H)
                    </span>
                  )}
                  <h3 className="text-xl font-bold text-indigo-950">{p.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 mb-4">{p.tagline}</p>

                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-4xl font-black font-mono text-indigo-950">{price}</span>
                    <span className="text-xs font-medium text-slate-500">once-off</span>
                  </div>
                  <p className="text-[11px] text-cyan-700 font-semibold mb-6">{p.billing}</p>

                  <div className="pt-4 border-t border-slate-100 mb-6">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-3">
                      What's Included:
                    </h4>
                    <ul className="space-y-2.5 text-xs text-slate-700">
                      {p.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.2" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <button
                  onClick={() => handleSimulateCheckout(p.title)}
                  className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    p.popular
                      ? "bg-cyan-500 text-indigo-950 hover:bg-cyan-400 shadow-glow"
                      : "bg-indigo-900 text-white hover:bg-indigo-800"
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>{p.ctaText} (PayFast / Card)</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Payment Gateways & Trust */}
        <div className="bg-slate-100 rounded-xl p-6 border border-slate-200 text-center text-xs text-slate-600">
          <div className="flex flex-wrap items-center justify-center gap-6 font-semibold mb-2 text-slate-700">
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-600" /> PayFast Instant EFT</span>
            <span className="flex items-center gap-1.5"><CreditCard className="w-4 h-4 text-cyan-600" /> Visa / Mastercard / Ozow</span>
            <span className="flex items-center gap-1.5"><Lock className="w-4 h-4 text-indigo-900" /> 256-Bit SSL Encrypted Checkout</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Payment webhooks instantly provision your account upon successful transaction.
          </p>
        </div>
      </main>
    </div>
  );
}
