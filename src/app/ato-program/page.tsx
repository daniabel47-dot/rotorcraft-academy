"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navigation/Navbar";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { 
  Building2, 
  Users, 
  FileCheck, 
  Award, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  ChevronRight, 
  Sparkles,
  X,
  CreditCard,
  Plus,
  Minus,
  Check,
  TrendingUp,
  Clock,
  ExternalLink
} from "lucide-react";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import { openSignUpModal } from "@/components/auth/SignUpModal";

export default function AtoProgramPage() {
  const router = useRouter();

  // Mock-Up ATO Dashboard Pop-Up State
  const [isAtoMockupOpen, setIsAtoMockupOpen] = useState(false);

  // Seat Provisioning Checkout Modal State
  const [seatCheckoutPlan, setSeatCheckoutPlan] = useState<{
    tierName: string;
    initialSeats: number;
    basePricePerSeat: number;
  } | null>(null);

  const [adjustableSeats, setAdjustableSeats] = useState(10);
  const [schoolName, setSchoolName] = useState("");
  const [cfiEmail, setCfiEmail] = useState("");
  const [isProcessingSeatCheckout, setIsProcessingSeatCheckout] = useState(false);
  const [seatProvisionSuccess, setSeatProvisionSuccess] = useState(false);

  const handleOpenSeatCheckout = (tierName: string, initialSeats: number, pricePerSeat: number) => {
    setSeatCheckoutPlan({
      tierName,
      initialSeats,
      basePricePerSeat: pricePerSeat,
    });
    setAdjustableSeats(initialSeats);
    setSeatProvisionSuccess(false);
  };

  const calculateTotalCost = () => {
    if (!seatCheckoutPlan) return 0;
    // Volume discount: >= 25 seats gets 10% discount
    const discount = adjustableSeats >= 25 ? 0.9 : 1.0;
    return Math.round(adjustableSeats * seatCheckoutPlan.basePricePerSeat * discount);
  };

  const handleConfirmSeatProvision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName || !cfiEmail) return;

    setIsProcessingSeatCheckout(true);

    setTimeout(() => {
      // Provision/update ATO profile with seat allocation
      UserManager.createUser({
        name: `CFI (${schoolName.split(" ")[0]})`,
        email: cfiEmail.trim(),
        flightSchool: schoolName.trim(),
        ato_name: schoolName.trim(),
        role: "ATO_MANAGER",
        canAddUsers: true,
        status: "ACTIVE",
        active_pass_type: "ATO_BUNDLE",
        access_expires_at: new Date(Date.now() + 365 * 86400000).toISOString(),
        access_until_revoked: true,
        student_seat_limit: adjustableSeats || 10,
        ato_seat_limit: 20,
      });

      ProfileManager.saveProfile({
        name: `CFI (${schoolName.split(" ")[0]})`,
        email: cfiEmail.trim(),
        flightSchool: schoolName.trim(),
        ato_name: schoolName.trim(),
        role: "ATO_MANAGER",
        canAddUsers: true,
        status: "ACTIVE",
        active_pass_type: "ATO_BUNDLE",
        student_seat_limit: adjustableSeats || 10,
        ato_seat_limit: 20,
      });

      setIsProcessingSeatCheckout(false);
      setSeatProvisionSuccess(true);
    }, 1000);
  };

  const bundles = [
    {
      name: "Student Cohort Pass",
      seats: "10 Student Seats",
      initialSeats: 10,
      pricePerSeat: 1450,
      price: "R 14,500",
      validity: "12 Months Pool Validity",
      features: [
        "Full access to 8 SACAA PPL(H) subjects",
        "Dedicated ATO CFI Dashboard",
        "Automated Ground Readiness PDF Sign-Offs",
        "Direct RAG Ground Tutor for all students",
        "Cohort Average Pass Tracking",
      ],
      popular: false,
    },
    {
      name: "Flight School Pro",
      seats: "25 Student Seats",
      initialSeats: 25,
      pricePerSeat: 1300, // discounted bulk rate
      price: "R 32,500",
      validity: "12 Months Pool Validity",
      features: [
        "Everything in Student Cohort",
        "Custom Flight School Branding on Certificates",
        "Instructor Performance Analytics by Subject",
        "Priority Customer & Syllabus Support",
        "Instant Seat Reallocation for Graduated Students",
      ],
      popular: true,
    },
    {
      name: "Academy Enterprise",
      seats: "50+ Student Seats",
      initialSeats: 50,
      pricePerSeat: 1100,
      price: "Custom ATO Quote",
      validity: "Multi-Year / Ongoing",
      features: [
        "Unlimited Instructor Accounts",
        "Dedicated Account Specialist",
        "Custom Internal Question Bank Ingestion",
        "API Integration with School Flight Management Systems",
        "Quarterly CAA Syllabus Review Briefings",
      ],
      popular: false,
      isQuote: true,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        {/* Banner */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-900 text-cyan-400 text-xs font-semibold mb-4">
            <Building2 className="w-3.5 h-3.5" />
            <span>Approved Training Organization (ATO) Partnership</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-indigo-950 dark:text-white tracking-tight">
            Certify Your Helicopter Students with Complete Confidence
          </h1>
          <p className="mt-4 text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
            Eliminate exam failures and ground school guesswork. Equip your helicopter flight academy with real-time student cohort monitoring and one-click SACAA CAR 61.02 Ground Theory Clearance Reports.
          </p>
          <div className="mt-6 flex justify-center gap-4">
            {/* Pop-up Simulator for ATO Dashboard (Does not store data) */}
            <button
              type="button"
              onClick={() => setIsAtoMockupOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-900 text-white font-bold text-xs hover:bg-indigo-850 transition-colors shadow-sm cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-cyan-400" />
              <span>Explore Live ATO Dashboard</span>
              <ChevronRight className="w-3.5 h-3.5 text-cyan-400" />
            </button>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-4">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-indigo-950 dark:text-white text-base mb-2">Cohort Progress Oversight</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Monitor individual student mock exam scores, completed study hours, and historical moving averages across all 8 helicopter ground subjects in real-time.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
              <FileCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-indigo-950 dark:text-white text-base mb-2">Automated CAA Clearance PDF</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              When a student consistently achieves ≥ 75% on mock exams, the system automatically activates official SACAA Ground Theory Clearance sign-off reports ready for instructor signature.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-cyan-400 flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5 text-cyan-500" />
            </div>
            <h3 className="font-bold text-indigo-950 dark:text-white text-base mb-2">Bulk License Management</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Issue instant student passes via email invitation links or activation codes. Transfer seats as older students pass CAA exams and graduate.
            </p>
          </div>
        </div>

        {/* Pricing Bundles */}
        <div className="mb-12">
          <h2 className="text-center text-2xl font-black text-indigo-950 dark:text-white tracking-tight mb-8">
            ATO Bulk License Tiers
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {bundles.map((b, idx) => (
              <div
                key={idx}
                className={`bg-white dark:bg-slate-900 rounded-2xl p-6 border flex flex-col justify-between ${
                  b.popular
                    ? "border-cyan-500 shadow-md ring-2 ring-cyan-500/20"
                    : "border-slate-200 dark:border-slate-800 shadow-xs"
                }`}
              >
                <div>
                  {b.popular && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-cyan-500 text-indigo-950 font-mono text-[10px] font-bold uppercase tracking-wider mb-2">
                      Most Popular For Flight Schools
                    </span>
                  )}
                  <h3 className="text-lg font-bold text-indigo-950 dark:text-white">{b.name}</h3>
                  <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 mb-3">{b.seats}</div>
                  <div className="text-3xl font-black font-mono text-indigo-950 dark:text-white mb-1">{b.price}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-6">{b.validity}</div>

                  <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 mb-6">
                    {b.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {b.isQuote ? (
                  <button
                    type="button"
                    onClick={() => openSignUpModal({
                      planId: "ato-enterprise",
                      category: "ATO"
                    })}
                    className="w-full py-2.5 px-4 rounded-xl text-center text-xs font-bold transition-all bg-indigo-900 text-white hover:bg-indigo-800 cursor-pointer"
                  >
                    Custom ATO Quote
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openSignUpModal({
                      planId: b.name.includes("Cohort") ? "ato-cohort" : "ato-pro",
                      category: "ATO"
                    })}
                    className={`w-full py-2.5 px-4 rounded-xl text-center text-xs font-bold transition-all cursor-pointer ${
                      b.popular
                        ? "bg-cyan-500 text-indigo-950 hover:bg-cyan-400 shadow-sm"
                        : "bg-indigo-900 text-white hover:bg-indigo-800"
                    }`}
                  >
                    Manage / Provision Seats
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* POP-UP SIMULATOR MODAL: ATO DASHBOARD MOCK-UP (SCREEN-CENTERED via ModalPortal) */}
      {isAtoMockupOpen && (
        <ModalPortal>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-4xl w-full p-6 sm:p-7 max-h-[92vh] overflow-y-auto animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-900 text-cyan-400 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300">
                      INTERACTIVE MOCK-UP PREVIEW
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">Simulated Dummy Data • Non-Persistent</span>
                  </div>
                  <h3 className="font-black text-lg text-indigo-950 dark:text-white">
                    Pretoria Helicopter Training Academy (ATO 0184)
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAtoMockupOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mock Analytics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Enrolled Students</span>
                <span className="text-2xl font-black font-mono text-indigo-950 dark:text-white">4 / 10</span>
                <span className="text-[10px] text-cyan-700 dark:text-cyan-400 font-semibold block mt-0.5">6 Seats Available</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Cohort Average</span>
                <span className="text-2xl font-black font-mono text-emerald-600">78.5%</span>
                <span className="text-[10px] text-emerald-700 font-semibold block mt-0.5">Above CAA 75%</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Mocks Completed</span>
                <span className="text-2xl font-black font-mono text-indigo-950 dark:text-white">49</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Full Simulations</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">CAA Ready</span>
                <span className="text-2xl font-black font-mono text-cyan-600">2 / 4</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Sign-Off Eligible</span>
              </div>
            </div>

            {/* Mock Roster List */}
            <div className="space-y-3 mb-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Simulated Student Roster & Sign-Offs (Demo)
              </h4>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                <div className="p-4 bg-slate-50/70 dark:bg-slate-850 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-slate-900 dark:text-white text-sm">Christiaan van der Merwe</strong>
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">CLEARED ≥ 75%</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      student@rotorcraft.co.za • 14 Mocks Logged • 42.5 Study Hrs • Avg: 78.5%
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold text-xs">
                    Clearance Ready
                  </span>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-slate-900 dark:text-white text-sm">Nandi Khumalo</strong>
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">CLEARED ≥ 75%</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      nandi.k@aviation.co.za • 18 Mocks Logged • 51.0 Study Hrs • Avg: 82.0%
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold text-xs">
                    Clearance Ready
                  </span>
                </div>

                <div className="p-4 bg-white dark:bg-slate-900 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-slate-900 dark:text-white text-sm">Liam O&apos;Connor</strong>
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">IN TRAINING</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      liam.oc@outlook.com • 6 Mocks Logged • 18.5 Study Hrs • Avg: 68.2%
                    </div>
                  </div>
                  <span className="text-slate-400 italic text-[11px]">
                    Locked (&lt;75%)
                  </span>
                </div>
              </div>
            </div>

            {/* Footer with Reset & Real Sign Up */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-slate-500 text-xs">
                Demo simulator resets completely when closed. No changes are saved.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAtoMockupOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Close Demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAtoMockupOpen(false);
                    openSignUpModal({ category: "ATO" });
                  }}
                  className="px-5 py-2 rounded-xl bg-cyan-500 text-indigo-950 font-bold text-xs shadow-glow hover:bg-cyan-400 transition-all cursor-pointer"
                >
                  Sign Up for Real ATO Portal
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* SEAT PROVISIONING CHECKOUT MODAL (SCREEN-CENTERED via ModalPortal) */}
      {seatCheckoutPlan && (
        <ModalPortal>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 sm:p-7 max-h-[92vh] overflow-y-auto animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 flex items-center justify-center font-bold">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    Provision ATO Student Seats
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Tier: {seatCheckoutPlan.tierName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSeatCheckoutPlan(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {seatProvisionSuccess ? (
              <div className="text-center py-6 space-y-4 animate-fadeIn">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-lg text-slate-900 dark:text-white">
                  {adjustableSeats} Student Seats Provisioned!
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Your flight school seat allocation has been upgraded to <strong>{adjustableSeats} seats</strong>. You can now immediately enroll students and manage candidate passes.
                </p>
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setSeatCheckoutPlan(null);
                      router.push("/ato/students");
                    }}
                    className="px-6 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs"
                  >
                    Open Student Roster & Allocate Seats
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmSeatProvision} className="space-y-4 text-xs">
                {/* Adjustable Seats Section */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Adjust Number of Student Seats:
                  </label>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAdjustableSeats((prev) => Math.max(5, prev - 1))}
                        className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-white flex items-center justify-center hover:bg-slate-100 font-bold text-base cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="number"
                        min={5}
                        max={100}
                        value={adjustableSeats}
                        onChange={(e) => setAdjustableSeats(Math.max(5, parseInt(e.target.value) || 5))}
                        className="w-20 text-center py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-base text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setAdjustableSeats((prev) => prev + 1)}
                        className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-white flex items-center justify-center hover:bg-slate-100 font-bold text-base cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 uppercase block">Total Cost (12 Months)</span>
                      <span className="text-2xl font-black font-mono text-indigo-950 dark:text-cyan-400">
                        R {calculateTotalCost().toLocaleString()}
                      </span>
                    </div>
                  </div>
                  {adjustableSeats >= 25 && (
                    <span className="text-[10px] font-mono text-emerald-600 font-semibold block">
                      ✓ Bulk Volume Discount (10% off) applied!
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Flight School Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="e.g., Pretoria Helicopter Training Academy"
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    CFI / Admin Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={cfiEmail}
                    onChange={(e) => setCfiEmail(e.target.value)}
                    placeholder="cfi@flyacademy.co.za"
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSeatCheckoutPlan(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessingSeatCheckout}
                    className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs transition-all shadow-glow flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isProcessingSeatCheckout ? (
                      <span>Activating Seats...</span>
                    ) : (
                      <>
                        <span>Provision {adjustableSeats} Seats (R {calculateTotalCost().toLocaleString()})</span>
                        <ArrowRight className="w-4 h-4 text-indigo-950" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
