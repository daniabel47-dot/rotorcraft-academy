"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navigation/Navbar";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { SignUpModal, openSignUpModal } from "@/components/auth/SignUpModal";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import { 
  CheckCircle2, 
  ShieldCheck, 
  Zap, 
  Lock, 
  CreditCard, 
  Sparkles, 
  Search, 
  ChevronDown, 
  Building2, 
  Mail, 
  Key, 
  Eye, 
  EyeOff, 
  X, 
  ArrowRight,
  Copy,
  Check,
  Award
} from "lucide-react";

interface CurrencyOption {
  code: string;
  name: string;
  country: string;
  flag: string;
  symbol: string;
  rateVsZar: number; // 1 ZAR in this currency
}

const MAJOR_CURRENCIES: CurrencyOption[] = [
  { code: "ZAR", name: "South African Rand", country: "South Africa", flag: "🇿🇦", symbol: "R", rateVsZar: 1.0 },
  { code: "USD", name: "US Dollar", country: "United States", flag: "🇺🇸", symbol: "$", rateVsZar: 0.055 },
  { code: "EUR", name: "Euro", country: "European Union", flag: "🇪🇺", symbol: "€", rateVsZar: 0.051 },
  { code: "GBP", name: "British Pound", country: "United Kingdom", flag: "🇬🇧", symbol: "£", rateVsZar: 0.043 },
  { code: "AUD", name: "Australian Dollar", country: "Australia", flag: "🇦🇺", symbol: "A$", rateVsZar: 0.084 },
  { code: "CAD", name: "Canadian Dollar", country: "Canada", flag: "🇨🇦", symbol: "C$", rateVsZar: 0.076 },
  { code: "AED", name: "UAE Dirham", country: "United Arab Emirates", flag: "🇦🇪", symbol: "AED", rateVsZar: 0.20 },
  { code: "CHF", name: "Swiss Franc", country: "Switzerland", flag: "🇨🇭", symbol: "CHF", rateVsZar: 0.049 },
  { code: "NZD", name: "New Zealand Dollar", country: "New Zealand", flag: "🇳🇿", symbol: "NZ$", rateVsZar: 0.091 },
  { code: "BWP", name: "Botswana Pula", country: "Botswana", flag: "🇧🇼", symbol: "P", rateVsZar: 0.75 },
  { code: "NAD", name: "Namibian Dollar", country: "Namibia", flag: "🇳🇦", symbol: "N$", rateVsZar: 1.0 },
];

export default function PricingPage() {
  const router = useRouter();

  // Searchable Currency State
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyOption>(MAJOR_CURRENCIES[0]); // ZAR default
  const [isCurrencyDropdownOpen, setIsCurrencyDropdownOpen] = useState(false);
  const [currencySearchQuery, setCurrencySearchQuery] = useState("");
  const currencyDropdownRef = useRef<HTMLDivElement>(null);

  // Checkout Modal State
  const [activePlanForCheckout, setActivePlanForCheckout] = useState<{
    id: string;
    title: string;
    durationDays: number;
    priceFormatted: string;
    zarAmount: number;
  } | null>(null);

  // Form Fields for Checkout
  const [fullName, setFullName] = useState("");
  const [atoName, setAtoName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"CARD" | "EFT" | "OZOW">("CARD");
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);

  // Completed Purchase Receipt State
  const [purchaseReceipt, setPurchaseReceipt] = useState<{
    txId: string;
    planTitle: string;
    amountPaid: string;
    name: string;
    email: string;
    atoName: string;
    passwordSent: string;
    expiresAt: string;
  } | null>(null);

  const [hasCopiedReceipt, setHasCopiedReceipt] = useState(false);

  // Auto-open Checkout / Plan Selection Modal if URL parameter ?checkout=true or ?signup=true is passed
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("checkout") || params.get("signup")) {
        const planParam = params.get("plan");
        const categoryParam = params.get("category");
        const category = categoryParam === "ATO" ? "ATO" : "STUDENT";
        const planId = planParam || (category === "ATO" ? "ato-cohort" : "student-6m");
        openSignUpModal({ planId, category });
      }
    }
  }, []);

  // Click outside to close currency dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(event.target as Node)) {
        setIsCurrencyDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter currencies
  const filteredCurrencies = useMemo(() => {
    const q = currencySearchQuery.toLowerCase().trim();
    if (!q) return MAJOR_CURRENCIES;
    return MAJOR_CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q)
    );
  }, [currencySearchQuery]);

  // Price formatting helper
  const formatPrice = (zarAmount: number) => {
    if (selectedCurrency.code === "ZAR") {
      return `R ${zarAmount.toLocaleString()}`;
    }
    const converted = zarAmount * selectedCurrency.rateVsZar;
    const rounded = Math.round(converted);
    return `${selectedCurrency.symbol} ${rounded.toLocaleString()}`;
  };

  const plans = [
    {
      id: "pass_6m",
      title: "6-Month Student Access Pass",
      tagline: "Ideal for full-time PPL(H) flight training blocks.",
      zarAmount: 1450,
      durationDays: 180,
      billing: "Single one-time payment • 180 Days Full Access",
      features: [
        "All 8 SACAA PPL(H) ground school subjects",
        "Unlimited Practice Mode with option rationales",
        "Timed SACAA Exam Simulator (75% pass standard)",
        "Weak Area Auto-Drill targeting sub-topics < 75%",
        "Closed RAG AI Ground Tutor assistant",
        "Detailed subject readiness score meters",
        "Instant student access provisioning",
      ],
      popular: true,
    },
    {
      id: "pass_12m",
      title: "12-Month Extended Pass",
      tagline: "Designed for part-time pilots balancing ground theory & flying.",
      zarAmount: 2250,
      durationDays: 365,
      billing: "Single one-time payment • 365 Days Full Access",
      features: [
        "Everything in the 6-Month Pass",
        "Extended 1-Year access guarantee",
        "Free syllabus updates for regulatory CAR changes",
        "Priority AI vector search grounding queue",
        "Downloadable revision summary sheets",
        "Seamless transfer to ATO tracking account",
      ],
      popular: false,
    },
  ];

  const handleGeneratePassword = () => {
    const prefixes = ["Rotor", "Alpha", "Flight", "Chopper", "Zulu", "Sierra"];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(100 + Math.random() * 900);
    const pass = `${prefix}!${num}`;
    setPassword(pass);
    setShowPassword(true);
  };

  const handleOpenCheckout = (p: (typeof plans)[0]) => {
    setActivePlanForCheckout({
      id: p.id,
      title: p.title,
      durationDays: p.durationDays,
      priceFormatted: formatPrice(p.zarAmount),
      zarAmount: p.zarAmount,
    });
  };

  const handleExecuteCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password || !activePlanForCheckout) return;

    setIsProcessingCheckout(true);

    setTimeout(() => {
      const expiresAt = "2099-12-31T23:59:59Z";
      const schoolName = atoName.trim() || `${fullName.trim()}'s Flight Academy [ATO]`;

      // 1. Provision user in UserManager automatically with ATO_MANAGER role and canAddUsers: true
      const newUser = UserManager.createUser({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password: password.trim(),
        initialPassword: password.trim(),
        role: "ATO_MANAGER",
        canAddUsers: true,
        status: "ACTIVE",
        active_pass_type: "ATO_BUNDLE",
        student_seat_limit: 10,
        ato_seat_limit: 20,
        access_expires_at: expiresAt,
        access_until_revoked: true,
        flightSchool: schoolName,
        ato_name: schoolName,
        primaryHelicopter: "Robinson R44 Raven II",
        phone: "+27 82 000 0000",
        splNumber: `ATO-REF-${Date.now().toString().slice(-6)}`,
        readiness_status: "APPROACHING",
      });

      // 2. Also sync to active profile session
      ProfileManager.saveProfile({
        name: newUser.name,
        email: newUser.email,
        flightSchool: schoolName,
        ato_name: schoolName,
        role: "ATO_MANAGER",
        status: "ACTIVE",
        access_expires_at: expiresAt,
        active_pass_type: "ATO_BUNDLE",
        student_seat_limit: 10,
        ato_seat_limit: 20,
      });

      const txId = `RCT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

      setPurchaseReceipt({
        txId,
        planTitle: activePlanForCheckout.title,
        amountPaid: activePlanForCheckout.priceFormatted,
        name: newUser.name,
        email: newUser.email,
        atoName: schoolName,
        passwordSent: password.trim(),
        expiresAt: expiresAt.split("T")[0],
      });

      setIsProcessingCheckout(false);
      setActivePlanForCheckout(null);
    }, 1200);
  };

  const handleCopyReceipt = () => {
    if (!purchaseReceipt) return;
    const txt = `ROTORCRAFT ACADEMY - PURCHASE RECEIPT & ACCOUNT CREDENTIALS\n` +
      `Transaction ID: ${purchaseReceipt.txId}\n` +
      `Plan: ${purchaseReceipt.planTitle} (${purchaseReceipt.amountPaid})\n` +
      `Platform Role: Approved Training Organization (ATO / CFI Manager)\n` +
      `Organization: ${purchaseReceipt.atoName}\n` +
      `Account Email: ${purchaseReceipt.email}\n` +
      `Password: ${purchaseReceipt.passwordSent}\n` +
      `Study Expiry: ${purchaseReceipt.expiresAt}\n` +
      `Login URL: https://rotorcraftacademy.co.za/login`;
    navigator.clipboard.writeText(txt);
    setHasCopiedReceipt(true);
    setTimeout(() => setHasCopiedReceipt(false), 3000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 text-xs font-semibold mb-3">
            <Zap className="w-3.5 h-3.5 text-cyan-600" />
            <span>Transparent, One-Time Access Passes</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-indigo-950 dark:text-white tracking-tight">
            Invest in First-Time SACAA Exam Passes
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300 text-sm">
            No recurring monthly traps. Choose a fixed 6-month or 12-month pass designed to see you completely through your SACAA PPL(H) theoretical exams.
          </p>

          {/* Searchable Currency Dropdown */}
          <div className="mt-6 flex flex-col items-center justify-center">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Select Display Currency
            </label>

            <div className="relative" ref={currencyDropdownRef}>
              <button
                type="button"
                onClick={() => setIsCurrencyDropdownOpen(!isCurrencyDropdownOpen)}
                className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-cyan-500 shadow-sm text-xs font-bold text-slate-800 dark:text-slate-100 transition-all cursor-pointer min-w-[240px] justify-between"
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{selectedCurrency.flag}</span>
                  <span className="font-mono text-cyan-700 dark:text-cyan-400 font-bold">{selectedCurrency.code}</span>
                  <span className="text-slate-600 dark:text-slate-300">({selectedCurrency.name})</span>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {/* Currency Dropdown Menu */}
              {isCurrencyDropdownOpen && (
                <div className="absolute top-full mt-2 w-72 left-1/2 -translate-x-1/2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl z-50 p-2 animate-fadeIn">
                  {/* Search input inside dropdown */}
                  <div className="relative mb-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoFocus
                      value={currencySearchQuery}
                      onChange={(e) => setCurrencySearchQuery(e.target.value)}
                      placeholder="Search currency or country..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-500 font-medium"
                    />
                  </div>

                  {/* List of Currencies */}
                  <div className="max-h-56 overflow-y-auto space-y-1">
                    {filteredCurrencies.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-400">
                        No matching currencies found.
                      </div>
                    ) : (
                      filteredCurrencies.map((c) => {
                        const isSelected = selectedCurrency.code === c.code;
                        return (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => {
                              setSelectedCurrency(c);
                              setIsCurrencyDropdownOpen(false);
                              setCurrencySearchQuery("");
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-cyan-50 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-200 font-bold border border-cyan-200 dark:border-cyan-800"
                                : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span>{c.flag}</span>
                              <span className="font-mono font-bold">{c.code}</span>
                              <span className="text-[11px] text-slate-500 truncate max-w-[120px]">{c.name}</span>
                            </div>
                            <span className="font-mono text-slate-400">{c.symbol}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {plans.map((p) => {
            const formattedPrice = formatPrice(p.zarAmount);
            return (
              <div
                key={p.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl p-8 border flex flex-col justify-between ${
                  p.popular
                    ? "border-cyan-500 shadow-lg ring-2 ring-cyan-500/20"
                    : "border-canvas-border dark:border-slate-800 shadow-card"
                }`}
              >
                <div>
                  {p.popular && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-cyan-500 text-indigo-950 font-mono text-[10px] font-bold uppercase tracking-wider mb-3">
                      Recommended For PPL(H)
                    </span>
                  )}
                  <h3 className="text-xl font-bold text-indigo-950 dark:text-white">{p.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">{p.tagline}</p>

                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-4xl font-black font-mono text-indigo-950 dark:text-white">
                      {formattedPrice}
                    </span>
                    <span className="text-xs font-medium text-slate-500">once-off</span>
                  </div>
                  <p className="text-[11px] text-cyan-700 dark:text-cyan-400 font-semibold mb-6">{p.billing}</p>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mb-6">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">
                      What&apos;s Included:
                    </h4>
                    <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                      {p.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openSignUpModal({ 
                    planId: p.id === "pass_6m" ? "student-6m" : "student-12m", 
                    category: "STUDENT" 
                  })}
                  className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    p.popular
                      ? "bg-cyan-500 text-indigo-950 hover:bg-cyan-400 shadow-glow"
                      : "bg-indigo-900 text-white hover:bg-indigo-800"
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Get {p.title} ({selectedCurrency.code})</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Flight School Bulk Licenses Banner */}
        <div className="mt-8 mb-8 p-6 rounded-2xl bg-indigo-900 text-white border border-indigo-950 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">Looking for Flight School / ATO Multi-Seat Packages?</h4>
              <p className="text-xs text-slate-300">
                Cadet Cohort passes (10, 25, 50+ seats) with dedicated CFI portal, student progress tracking, and Super Admin oversight.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openSignUpModal({ category: "ATO" })}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0"
          >
            <span>Explore ATO Packages</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Payment Gateways & Trust */}
        <div className="bg-slate-100 dark:bg-slate-850 rounded-xl p-6 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center justify-center gap-6 font-semibold mb-2 text-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-600" /> PayFast Instant EFT</span>
            <span className="flex items-center gap-1.5"><CreditCard className="w-4 h-4 text-cyan-600" /> Visa / Mastercard / Ozow</span>
            <span className="flex items-center gap-1.5"><Lock className="w-4 h-4 text-indigo-900 dark:text-cyan-400" /> 256-Bit SSL Encrypted Checkout</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Instant account activation. Student cadet passes provision an isolated student study engine. Flight school packages provision dedicated ATO consoles with up to 20 other ATO staff seats and dedicated student seats.
          </p>
        </div>
      </main>

      {/* CHECKOUT MODAL (Screen-Centered via ModalPortal) */}
      {activePlanForCheckout && (
        <ModalPortal isOpen={!!activePlanForCheckout} onClose={() => setActivePlanForCheckout(null)} maxWidth="max-w-lg">
          <div className="relative p-6 sm:p-7">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 flex items-center justify-center font-bold">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    Activate Ground School Pass
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {activePlanForCheckout.title} • {activePlanForCheckout.priceFormatted}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePlanForCheckout(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Creation Form */}
            <form onSubmit={handleExecuteCheckout} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-cyan-950 dark:text-cyan-200 leading-relaxed">
                <strong>Automatic ATO Role Provisioning:</strong> Creating your profile here automatically configures your account with Approved Training Organization (ATO / CFI) manager privileges and sends login credentials with your purchase receipt.
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Christiaan van der Merwe"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Flight School / ATO Name <span className="text-slate-400">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={atoName}
                  onChange={(e) => setAtoName(e.target.value)}
                  placeholder="e.g., Pretoria Helicopter Training Academy [ATO 0184]"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pilot@rotorcraft.co.za"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Create Password <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-cyan-500" />
                    <span>Generate Strong Password</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter or generate your password..."
                    className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Select Payment Method:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("CARD")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      paymentMethod === "CARD"
                        ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 font-bold text-cyan-900 dark:text-cyan-200"
                        : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    Credit / Debit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("EFT")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      paymentMethod === "EFT"
                        ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 font-bold text-cyan-900 dark:text-cyan-200"
                        : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    Instant EFT
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("OZOW")}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      paymentMethod === "OZOW"
                        ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 font-bold text-cyan-900 dark:text-cyan-200"
                        : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    Ozow Pay
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActivePlanForCheckout(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessingCheckout}
                  className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs transition-all shadow-glow flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessingCheckout ? (
                    <span>Processing Secure Gateway...</span>
                  ) : (
                    <>
                      <span>Pay {activePlanForCheckout.priceFormatted} & Activate</span>
                      <ArrowRight className="w-4 h-4 text-indigo-950" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* PURCHASE RECEIPT MODAL (Screen-Centered via ModalPortal) */}
      {purchaseReceipt && (
        <ModalPortal isOpen={!!purchaseReceipt} onClose={() => setPurchaseReceipt(null)} maxWidth="max-w-xl">
          <div className="relative p-6 sm:p-7">
            <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                  Payment Successful & Account Provisioned!
                </h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1 font-mono">
                  <span>Transaction ID: {purchaseReceipt.txId}</span>
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Thank you, <strong>{purchaseReceipt.name}</strong>. Your payment of <strong>{purchaseReceipt.amountPaid}</strong> has cleared. Your profile has been created with <strong>Approved Training Organization (ATO / CFI Manager)</strong> access.
              </p>

              {/* Highlighted Credentials & Invoice Box */}
              <div className="p-4 rounded-xl bg-indigo-950 text-white border border-indigo-900 space-y-3 font-mono">
                <div className="flex items-center justify-between border-b border-indigo-900 pb-2">
                  <span className="text-[11px] uppercase tracking-wider text-cyan-400 font-bold flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5" />
                    <span>ATO Account Credentials & Receipt</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyReceipt}
                    className="px-2.5 py-1 rounded bg-indigo-900 hover:bg-indigo-800 text-cyan-300 text-[10px] font-bold flex items-center gap-1 border border-indigo-700 cursor-pointer"
                  >
                    {hasCopiedReceipt ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{hasCopiedReceipt ? "Copied!" : "Copy Receipt"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Platform Role</span>
                    <span className="text-emerald-400 font-bold">ATO Flight School Manager</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Organization / School</span>
                    <span className="text-white font-bold">{purchaseReceipt.atoName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Username / Email</span>
                    <span className="text-white font-bold">{purchaseReceipt.email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Password</span>
                    <span className="text-amber-300 font-bold bg-indigo-900 px-1.5 py-0.5 rounded border border-indigo-800 inline-block">
                      {purchaseReceipt.passwordSent}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Pass Validity</span>
                    <span className="text-cyan-300 font-bold">Active Until {purchaseReceipt.expiresAt}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Can Add Users</span>
                    <span className="text-emerald-400 font-bold">Yes (Cadets & Instructors)</span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <Mail className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                <span>An automated tax receipt and onboarding confirmation email has been dispatched to <strong>{purchaseReceipt.email}</strong>.</span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setPurchaseReceipt(null);
                  router.push("/ato/dashboard");
                }}
                className="px-6 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs flex items-center gap-2 transition-all shadow-sm cursor-pointer"
              >
                <span>Go to ATO Flight School Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
