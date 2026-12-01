"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { 
  Building2, 
  Mail, 
  Phone, 
  Send, 
  CheckCircle2, 
  ShieldCheck, 
  Clock, 
  MapPin, 
  ChevronRight,
  Sparkles
} from "lucide-react";

export default function ContactPage() {
  const [schoolName, setSchoolName] = useState("");
  const [atoNumber, setAtoNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [cadetCount, setCadetCount] = useState("50+ Students");
  const [fleetDetails, setFleetDetails] = useState("Robinson R22 & R44");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName || !contactName || !email) return;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-900 text-cyan-400 text-xs font-semibold mb-3">
            <Building2 className="w-3.5 h-3.5" />
            <span>Flight School & Academy Enterprise Partnership</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-indigo-950 dark:text-white tracking-tight">
            Request a Custom ATO Enterprise Quote
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300 text-sm">
            Equip your entire flight training organization with bulk multi-year student licenses, custom syllabus question bank ingestion, and dedicated CAA compliance auditing.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Left Info Column */}
          <div className="space-y-6 md:col-span-1">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-xs">
              <h3 className="font-bold text-sm text-indigo-950 dark:text-white uppercase tracking-wider">
                Direct Operations Desk
              </h3>
              
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">ATO Enterprise Desk</div>
                  <a href="mailto:ato@rotorcraftacademy.co.za" className="text-cyan-700 dark:text-cyan-400 hover:underline font-mono">
                    ato@rotorcraftacademy.co.za
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">Flight Ops Support</div>
                  <div className="text-slate-600 dark:text-slate-400 font-mono">+27 (0)12 555 0198</div>
                  <div className="text-[10px] text-slate-400">Mon - Fri: 08:00 - 17:00 SAST</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">Flight Deck HQ</div>
                  <div className="text-slate-600 dark:text-slate-400">
                    Wonderboom National Airport (FAWB)<br />
                    Pretoria, Gauteng, South Africa
                  </div>
                </div>
              </div>
            </div>

            {/* Regulatory Compliance Callout */}
            <div className="bg-indigo-950 text-white rounded-2xl p-6 border border-indigo-900 shadow-sm space-y-2.5 text-xs">
              <div className="flex items-center gap-2 text-cyan-400 font-bold font-mono text-[11px] uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <span>SACAA CAR 61.02 Ready</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                All Enterprise accounts include automatic sign-off audit generation and syllabus compliance logs ready for official CAA inspections.
              </p>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-7 border border-slate-200 dark:border-slate-800 shadow-card md:col-span-2">
            {submitted ? (
              <div className="text-center py-12 space-y-4 animate-fadeIn">
                <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  Quote Request Dispatched
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  Thank you, <strong>{contactName}</strong> from <strong>{schoolName}</strong>. Our flight operations liaison will prepare a tailored multi-seat proposal and reach out to you within 24 business hours.
                </p>
                <div className="pt-4">
                  <Link
                    href="/ato-program"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 text-cyan-400 font-bold text-xs hover:bg-indigo-800 transition-colors"
                  >
                    <span>Return to Flight School Overview</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Flight School / ATO Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="e.g. Pretoria Helicopter Training Academy"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      SACAA ATO License # <span className="text-slate-400">(If applicable)</span>
                    </label>
                    <input
                      type="text"
                      value={atoNumber}
                      onChange={(e) => setAtoNumber(e.target.value)}
                      placeholder="e.g. ATO 0184"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Contact Name & Role *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Capt. J. Steyn (CFI)"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Official Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="cfi@flyacademy.co.za"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Phone / Mobile
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+27 82 555 0100"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Estimated Active Students / Annual Intake
                    </label>
                    <select
                      value={cadetCount}
                      onChange={(e) => setCadetCount(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium cursor-pointer"
                    >
                      <option value="10-25 Students">10 - 25 Students (Student Cohort)</option>
                      <option value="25-50 Students">25 - 50 Students (Flight School Pro)</option>
                      <option value="50-100 Students">50 - 100 Students (Academy Enterprise)</option>
                      <option value="100+ Students">100+ Students (National Multi-Base Academy)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Primary Fleet Helicopters
                    </label>
                    <input
                      type="text"
                      value={fleetDetails}
                      onChange={(e) => setFleetDetails(e.target.value)}
                      placeholder="e.g. 4x R22 Beta II, 2x R44 Raven II, 1x Bell 206"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Specific Training Requirements or Ingestion Needs
                  </label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your flight school's ground school schedule, custom question requirements, LMS integration needs..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs flex items-center gap-2 shadow-glow transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4 text-indigo-950" />
                    <span>Submit Enterprise Quote Request</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
