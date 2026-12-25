"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { UserManager } from "@/lib/userManager";
import { SchoolManager, SCHOOLS_UPDATED_EVENT } from "@/lib/schoolManager";
import { DEFAULT_ENTERPRISE_SPECIALIST } from "@/lib/packageEntitlements";
import { SUBJECTS } from "@/lib/data/subjects";
import { PackageLockedPanel } from "@/components/ato/PackageLockedPanel";
import { OPEN_SUPPORT_WIDGET_EVENT } from "@/lib/messageNotificationEngine";
import {
  PackageTier,
  Question,
  RegisteredSchool,
  SubjectCode,
  SyllabusBriefing,
  UserProfile,
} from "@/types";
import {
  Crown,
  Database,
  Webhook,
  CalendarClock,
  Headphones,
  Users,
  Plus,
  Upload,
  Trash2,
  Key,
  Copy,
  Check,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Send,
  Mail,
  Phone,
  Clock,
  Download,
} from "lucide-react";

type EnterpriseTab = "QUESTIONS" | "FMS" | "BRIEFINGS" | "SPECIALIST";

export default function AtoEnterpriseSuitePage() {
  const [activeAto, setActiveAto] = useState<UserProfile>(() => UserManager.getActiveAtoUser());
  const [school, setSchool] = useState<RegisteredSchool | undefined>(undefined);
  const [packageTier, setPackageTier] = useState<PackageTier>("ATO_COHORT");
  const [isEnterprise, setIsEnterprise] = useState(false);
  const [activeTab, setActiveTab] = useState<EnterpriseTab>("QUESTIONS");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Custom Internal Question Bank state
  const [internalQuestions, setInternalQuestions] = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [qSubject, setQSubject] = useState<SubjectCode>("POF_H");
  const [qText, setQText] = useState("");
  const [qOptA, setQOptA] = useState("");
  const [qOptB, setQOptB] = useState("");
  const [qOptC, setQOptC] = useState("");
  const [qOptD, setQOptD] = useState("");
  const [qCorrect, setQCorrect] = useState<"A" | "B" | "C" | "D">("A");
  const [qRef, setQRef] = useState("");
  const [ingesting, setIngesting] = useState(false);

  // FMS API Integration state
  const [keyLabel, setKeyLabel] = useState("FlightLogger / MyFBO Sync Key");
  const [newlyGeneratedKey, setNewlyGeneratedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [fmsBusy, setFmsBusy] = useState(false);

  // Quarterly CAA Briefings state
  const [briefings, setBriefings] = useState<SyllabusBriefing[]>([]);
  const [loadingBriefings, setLoadingBriefings] = useState(false);
  const [bookingBriefingId, setBookingBriefingId] = useState<string | null>(null);
  const [preferredDate, setPreferredDate] = useState("");
  const [bookingNotes, setBookingNotes] = useState("");

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(() => {
    const sync = () => {
      const ato = UserManager.getActiveAtoUser();
      setActiveAto(ato);
      const pkg = UserManager.getPackageContextForUser(ato);
      setSchool(pkg.school);
      setPackageTier(pkg.entitlements.tier);
      setIsEnterprise(pkg.entitlements.isEnterprise);
      if (pkg.school?.fmsIntegration?.webhookUrl) {
        setWebhookUrl(pkg.school.fmsIntegration.webhookUrl);
      }
    };

    sync();
    Promise.all([
      SchoolManager.fetchSchoolsFromServer(),
      UserManager.fetchUsersFromServer(),
    ])
      .then(sync)
      .catch(() => {});

    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, sync);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener(SCHOOLS_UPDATED_EVENT, sync);
    };
  }, []);

  // Load Enterprise question bank & briefings when entitled
  useEffect(() => {
    if (!isEnterprise) return;
    const schoolId = school?.id || "";
    const schoolName = school?.displayName || activeAto.flightSchool || activeAto.ato_name || "";
    const qs = new URLSearchParams({
      schoolId,
      schoolName,
      actorId: activeAto.id || "",
    }).toString();

    setLoadingQuestions(true);
    fetch(`/api/ato/question-bank?${qs}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.questions)) setInternalQuestions(d.questions);
      })
      .catch(() => {})
      .finally(() => setLoadingQuestions(false));

    setLoadingBriefings(true);
    fetch(`/api/ato/briefings?${qs}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.briefings)) setBriefings(d.briefings);
      })
      .catch(() => {})
      .finally(() => setLoadingBriefings(false));
  }, [isEnterprise, school?.id, school?.displayName, activeAto.id, activeAto.flightSchool, activeAto.ato_name]);

  if (!isEnterprise) {
    return (
      <div className="space-y-6 pb-12">
        <PackageLockedPanel
          currentTier={packageTier}
          requiredTier="ATO_ENTERPRISE"
          featureTitle="Academy Enterprise Suite"
          featureDescription="Unlock enterprise-scale capabilities built for multi-instructor helicopter academies, including Unlimited Instructor Accounts, Custom Internal Question Bank Ingestion, School FMS API Integration, Quarterly CAA Syllabus Briefings, and a Dedicated Account Specialist."
          highlights={[
            "Unlimited Instructor & Examiner Accounts with zero seat caps",
            "Custom Internal Question Bank Ingestion (CSV/JSON & manual builder)",
            "REST API & Webhook Integration with School Flight Management Systems (FMS)",
            "Quarterly SACAA Syllabus Review Briefings & Dedicated Account Specialist",
          ]}
        />
      </div>
    );
  }

  const specialist = school?.accountSpecialist || DEFAULT_ENTERPRISE_SPECIALIST;
  const fmsConfig = school?.fmsIntegration;

  const handleAddInternalQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim() || !qOptA.trim() || !qOptB.trim()) return;
    setIngesting(true);
    try {
      const subj = SUBJECTS.find((s) => s.code === qSubject);
      const res = await fetch("/api/ato/question-bank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ingest",
          schoolId: school?.id,
          schoolName: school?.displayName || activeAto.flightSchool || activeAto.ato_name,
          actorId: activeAto.id,
          actorName: activeAto.name,
          question: {
            subject_code: qSubject,
            subject_name: subj?.name || qSubject,
            question_text: qText.trim(),
            syllabus_reference: qRef.trim() || `${school?.name || "ATO"} Internal SOP`,
            options: [
              { option_id: "A", text: qOptA.trim(), is_correct: qCorrect === "A" },
              { option_id: "B", text: qOptB.trim(), is_correct: qCorrect === "B" },
              ...(qOptC.trim() ? [{ option_id: "C", text: qOptC.trim(), is_correct: qCorrect === "C" }] : []),
              ...(qOptD.trim() ? [{ option_id: "D", text: qOptD.trim(), is_correct: qCorrect === "D" }] : []),
            ],
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data?.error || "Failed to ingest question.");
      } else {
        setInternalQuestions(data.questions || []);
        setQText("");
        setQOptA("");
        setQOptB("");
        setQOptC("");
        setQOptD("");
        setQRef("");
        showToast("success", "Internal question ingested into your school's private question bank.");
      }
    } catch (err: any) {
      showToast("error", err?.message || "Network error during ingestion.");
    } finally {
      setIngesting(false);
    }
  };

  const handleBulkJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];
      if (list.length === 0) {
        showToast("error", "JSON file must contain an array of questions.");
        return;
      }
      setIngesting(true);
      const res = await fetch("/api/ato/question-bank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ingest",
          schoolId: school?.id,
          schoolName: school?.displayName || activeAto.flightSchool || activeAto.ato_name,
          actorId: activeAto.id,
          actorName: activeAto.name,
          questions: list,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data?.error || "Bulk ingestion failed.");
      } else {
        setInternalQuestions(data.questions || []);
        showToast("success", `Ingested ${data.ingestedCount} internal questions into your school bank.`);
      }
    } catch {
      showToast("error", "Invalid JSON file format.");
    } finally {
      setIngesting(false);
      e.target.value = "";
    }
  };

  const handleDeleteInternalQuestion = async (questionId: string) => {
    const res = await fetch("/api/ato/question-bank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete",
        questionId,
        schoolId: school?.id,
        schoolName: school?.displayName || activeAto.flightSchool || activeAto.ato_name,
        actorId: activeAto.id,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setInternalQuestions(data.questions || []);
      showToast("success", "Internal question removed.");
    }
  };

  const handleDownloadJsonTemplate = () => {
    const sample = [
      {
        subject_code: "POF_H",
        question_text: "At what indicated airspeed should the school's R44 autorotation entry be stabilized?",
        syllabus_reference: "School SOP Rev 3.2",
        options: [
          { option_id: "A", text: "60–70 KIAS", is_correct: true, explanation: "Standard R44 autorotation glide speed." },
          { option_id: "B", text: "35 KIAS", is_correct: false, explanation: "Below minimum rate of descent airspeed." },
          { option_id: "C", text: "100 KIAS", is_correct: false, explanation: "Exceeds normal autorotation target." },
          { option_id: "D", text: "20 KIAS", is_correct: false, explanation: "Excessive sink rate." },
        ],
      },
    ];
    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ato_internal_question_bank_template.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateFmsKey = async () => {
    if (!school) {
      showToast("error", "Please ensure your school is registered in School Management first.");
      return;
    }
    setFmsBusy(true);
    try {
      const res = await fetch("/api/ato/fms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_key",
          schoolId: school.id,
          actorId: activeAto.id,
          label: keyLabel.trim() || "Primary FMS API Key",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data?.error || "Failed to generate FMS API key.");
      } else {
        setNewlyGeneratedKey(data.plaintextKey);
        if (data.school) {
          setSchool(data.school);
          SchoolManager.fetchSchoolsFromServer().catch(() => {});
        }
        showToast("success", "New FMS API key generated! Copy it now — it will only be shown once.");
      }
    } finally {
      setFmsBusy(false);
    }
  };

  const handleRevokeFmsKey = async (keyId: string) => {
    if (!school) return;
    setFmsBusy(true);
    try {
      const res = await fetch("/api/ato/fms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "revoke_key",
          schoolId: school.id,
          actorId: activeAto.id,
          keyId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.school) {
        setSchool(data.school);
        SchoolManager.fetchSchoolsFromServer().catch(() => {});
        showToast("success", "API key revoked.");
      }
    } finally {
      setFmsBusy(false);
    }
  };

  const handleSaveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!school) return;
    setFmsBusy(true);
    try {
      const res = await fetch("/api/ato/fms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_webhook",
          schoolId: school.id,
          actorId: activeAto.id,
          webhookUrl: webhookUrl.trim(),
          enabled: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.school) {
        setSchool(data.school);
        showToast("success", "FMS webhook endpoint saved.");
      } else {
        showToast("error", data?.error || "Failed to save webhook.");
      }
    } finally {
      setFmsBusy(false);
    }
  };

  const handleTestWebhook = async () => {
    if (!school) return;
    setFmsBusy(true);
    try {
      const res = await fetch("/api/ato/fms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_webhook",
          schoolId: school.id,
          actorId: activeAto.id,
        }),
      });
      const data = await res.json();
      if (res.ok && data.school) {
        setSchool(data.school);
        showToast("success", "Webhook test event dispatched.");
      }
    } finally {
      setFmsBusy(false);
    }
  };

  const handleRequestBriefingSession = async (briefingId: string) => {
    const res = await fetch("/api/ato/briefings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "request_session",
        briefingId,
        schoolId: school?.id,
        schoolName: school?.displayName || activeAto.flightSchool || activeAto.ato_name,
        actorId: activeAto.id,
        requestedBy: activeAto.name,
        requestedEmail: activeAto.email,
        preferredDate,
        notes: bookingNotes,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setBriefings(data.briefings || []);
      setBookingBriefingId(null);
      setPreferredDate("");
      setBookingNotes("");
      showToast("success", "Quarterly CAA Syllabus Review Briefing session requested!");
    } else {
      showToast("error", data?.error || "Could not schedule briefing.");
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 rounded-2xl p-6 sm:p-7 text-white shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-indigo-950 font-mono text-[10px] font-black uppercase">
              <Crown className="w-3 h-3" />
              <span>Academy Enterprise Active</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-mono text-[10px] font-bold">
              <Users className="w-3 h-3" />
              <span>Unlimited Instructor Accounts</span>
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">
            Academy Enterprise Suite — {school?.displayName || activeAto.flightSchool || "Flight Academy"}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Manage custom internal question bank ingestion, School Flight Management System (FMS) API integration, quarterly CAA syllabus briefings, and your dedicated account specialist.
          </p>
        </div>

        <Link
          href="/ato/students"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs transition-colors flex-shrink-0"
        >
          <Users className="w-4 h-4" />
          <span>Manage Unlimited Instructors</span>
        </Link>
      </div>

      {toast && (
        <div
          className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm ${
            toast.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
              : "bg-rose-50 border border-rose-200 text-rose-900"
          }`}
        >
          {toast.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { id: "QUESTIONS" as EnterpriseTab, label: "Custom Question Bank", icon: Database },
          { id: "FMS" as EnterpriseTab, label: "FMS API Integration", icon: Webhook },
          { id: "BRIEFINGS" as EnterpriseTab, label: "Quarterly CAA Briefings", icon: CalendarClock },
          { id: "SPECIALIST" as EnterpriseTab, label: "Dedicated Account Specialist", icon: Headphones },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? "bg-indigo-900 text-cyan-300 shadow-sm"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CUSTOM INTERNAL QUESTION BANK INGESTION */}
      {activeTab === "QUESTIONS" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-black text-indigo-950 dark:text-white">
                  Custom Internal Question Bank Ingestion
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ingest your flight school&apos;s proprietary SOP, fleet-specific, or internal ground exam questions. Strictly isolated to your school&apos;s enrolled students.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleDownloadJsonTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON Template</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-black cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Bulk Upload JSON</span>
                  <input type="file" accept=".json,application/json" onChange={handleBulkJsonUpload} className="hidden" />
                </label>
              </div>
            </div>

            <form onSubmit={handleAddInternalQuestion} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                    SACAA Subject
                  </label>
                  <select
                    value={qSubject}
                    onChange={(e) => setQSubject(e.target.value as SubjectCode)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                    Internal SOP / Syllabus Reference
                  </label>
                  <input
                    type="text"
                    value={qRef}
                    onChange={(e) => setQRef(e.target.value)}
                    placeholder="e.g., School R44 SOP Section 4.2"
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Question Stem *
                </label>
                <textarea
                  required
                  rows={2}
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Enter your internal flight school question..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={qOptA}
                  onChange={(e) => setQOptA(e.target.value)}
                  placeholder="Option A *"
                  className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <input
                  type="text"
                  required
                  value={qOptB}
                  onChange={(e) => setQOptB(e.target.value)}
                  placeholder="Option B *"
                  className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <input
                  type="text"
                  value={qOptC}
                  onChange={(e) => setQOptC(e.target.value)}
                  placeholder="Option C (Optional)"
                  className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <input
                  type="text"
                  value={qOptD}
                  onChange={(e) => setQOptD(e.target.value)}
                  placeholder="Option D (Optional)"
                  className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Correct Option:</span>
                  {(["A", "B", "C", "D"] as const).map((letter) => (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => setQCorrect(letter)}
                      className={`w-8 h-8 rounded-lg font-mono font-bold cursor-pointer ${
                        qCorrect === letter
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {letter}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={ingesting}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{ingesting ? "Ingesting..." : "Ingest Internal Question"}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card">
            <h3 className="text-sm font-black text-indigo-950 dark:text-white mb-3">
              Ingested School Questions ({internalQuestions.length})
            </h3>
            {loadingQuestions ? (
              <p className="text-xs text-slate-400">Loading school question bank...</p>
            ) : internalQuestions.length === 0 ? (
              <p className="text-xs text-slate-400">
                No custom internal questions ingested yet. Add one above or upload a JSON bank.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {internalQuestions.map((q) => (
                  <div key={q.question_id} className="py-3 flex items-start justify-between gap-4 text-xs">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-900">
                          {q.subject_code}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{q.syllabus_reference}</span>
                      </div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{q.question_text}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteInternalQuestion(q.question_id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer flex-shrink-0"
                      title="Delete internal question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FMS API INTEGRATION */}
      {activeTab === "FMS" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-5">
            <div>
              <h2 className="text-base font-black text-indigo-950 dark:text-white">
                School Flight Management System (FMS) API Keys
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Connect FlightLogger, MyFBO, Talon ETA, or your custom academy ERP to sync student enrollments and SACAA ground readiness automatically.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 text-xs">
              <input
                type="text"
                value={keyLabel}
                onChange={(e) => setKeyLabel(e.target.value)}
                placeholder="Key label (e.g., FlightLogger Production)"
                className="flex-1 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={handleGenerateFmsKey}
                disabled={fmsBusy}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs cursor-pointer disabled:opacity-50"
              >
                <Key className="w-4 h-4" />
                <span>Generate FMS API Key</span>
              </button>
            </div>

            {newlyGeneratedKey && (
              <div className="p-4 rounded-xl bg-indigo-950 text-white border border-cyan-500/50 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-cyan-400 font-bold uppercase text-[10px]">
                    New Secret API Key (Copy Now — Shown Once)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(newlyGeneratedKey);
                      setCopiedKey(true);
                      setTimeout(() => setCopiedKey(false), 2500);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-900 hover:bg-indigo-800 text-cyan-300 text-[10px] font-bold cursor-pointer"
                  >
                    {copiedKey ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey ? "Copied" : "Copy Key"}</span>
                  </button>
                </div>
                <div className="break-all text-amber-300">{newlyGeneratedKey}</div>
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
              {(fmsConfig?.apiKeys || []).length === 0 ? (
                <div className="p-4 text-slate-400 text-center">No FMS API keys generated yet.</div>
              ) : (
                (fmsConfig?.apiKeys || []).map((k) => (
                  <div key={k.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{k.label}</span>
                        {k.revokedAt ? (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">REVOKED</span>
                        ) : (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">ACTIVE</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {k.keyPrefix} • Created {k.createdAt.split("T")[0]}
                        {k.lastUsedAt ? ` • Last used ${k.lastUsedAt.split("T")[0]}` : ""}
                      </div>
                    </div>
                    {!k.revokedAt && (
                      <button
                        type="button"
                        onClick={() => handleRevokeFmsKey(k.id)}
                        className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold text-[11px] cursor-pointer"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Webhook Configuration */}
            <form onSubmit={handleSaveWebhook} className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
              <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                FMS Outbound Webhook Endpoint (Enrollment, Clearance &amp; Graduation Events)
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://fms.yourflightschool.co.za/webhooks/rotorcraft"
                  className="flex-1 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
                <button
                  type="submit"
                  disabled={fmsBusy}
                  className="px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold cursor-pointer"
                >
                  Save Webhook
                </button>
                <button
                  type="button"
                  onClick={handleTestWebhook}
                  disabled={fmsBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Test</span>
                </button>
              </div>
              {fmsConfig?.lastWebhookStatus && (
                <div className="text-[11px] font-mono text-emerald-700">
                  Last Test: {fmsConfig.lastWebhookStatus}
                </div>
              )}
            </form>

            {/* Live REST Example */}
            <div className="p-4 rounded-xl bg-slate-950 text-slate-200 font-mono text-[11px] space-y-2 overflow-x-auto">
              <div className="text-cyan-400 font-bold uppercase text-[10px]">
                Live Enterprise REST Endpoints
              </div>
              <div># 1. Pull real-time cohort roster &amp; SACAA readiness status</div>
              <div className="text-emerald-300">
                curl -H &quot;X-API-Key: YOUR_FMS_KEY&quot; https://rotorcraftacademy.co.za/api/v1/fms/students
              </div>
              <div className="pt-1"># 2. Enroll a student directly from your Flight Management System</div>
              <div className="text-emerald-300">
                curl -X POST -H &quot;X-API-Key: YOUR_FMS_KEY&quot; -H &quot;Content-Type: application/json&quot; -d &apos;&#123;&quot;name&quot;:&quot;Pilot Name&quot;,&quot;email&quot;:&quot;pilot@ato.co.za&quot;&#125;&apos; https://rotorcraftacademy.co.za/api/v1/fms/students
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: QUARTERLY CAA SYLLABUS REVIEW BRIEFINGS */}
      {activeTab === "BRIEFINGS" && (
        <div className="space-y-4">
          {loadingBriefings ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading quarterly briefings...</div>
          ) : (
            briefings.map((b) => (
              <div
                key={b.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-mono text-[10px] font-black px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                        {b.quarter}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">{b.sacaaReference}</span>
                    </div>
                    <h3 className="text-base font-black text-indigo-950 dark:text-white">{b.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{b.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBookingBriefingId(bookingBriefingId === b.id ? null : b.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs flex-shrink-0 cursor-pointer"
                  >
                    <CalendarClock className="w-4 h-4" />
                    <span>Schedule Live Briefing</span>
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold uppercase text-[10px] text-indigo-900 dark:text-cyan-400 mb-2">
                      Key SACAA Regulatory &amp; Exam Changes
                    </div>
                    <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {b.keyChanges.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900">
                    <div className="font-bold uppercase text-[10px] text-emerald-800 dark:text-emerald-300 mb-2">
                      Recommended ATO Action Items
                    </div>
                    <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {b.actionItems.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {bookingBriefingId === b.id && (
                  <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-3 text-xs">
                    <div className="font-bold text-indigo-950 dark:text-white">
                      Book Live Instructor Briefing for {b.quarter}
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="date"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                      <input
                        type="text"
                        value={bookingNotes}
                        onChange={(e) => setBookingNotes(e.target.value)}
                        placeholder="Topics or instructor questions to cover..."
                        className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setBookingBriefingId(null)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRequestBriefingSession(b.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-900 text-cyan-300 font-bold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Confirm Request</span>
                      </button>
                    </div>
                  </div>
                )}

                {b.schoolRequests && b.schoolRequests.length > 0 && (
                  <div className="text-[11px] text-emerald-700 font-mono">
                    ✓ Briefing session requested ({b.schoolRequests[0].preferredDate}) — Status: {b.schoolRequests[0].status}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: DEDICATED ACCOUNT SPECIALIST */}
      {activeTab === "SPECIALIST" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-900 text-amber-300 flex items-center justify-center font-black text-lg border border-amber-400/40">
                {specialist.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")
                  .toUpperCase()}
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                  Dedicated Enterprise Account Specialist
                </span>
                <h2 className="text-xl font-black text-indigo-950 dark:text-white mt-1">
                  {specialist.name}
                </h2>
                <p className="text-xs text-slate-500">{specialist.title}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_SUPPORT_WIDGET_EVENT))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs cursor-pointer"
            >
              <Headphones className="w-4 h-4" />
              <span>Open Direct Priority Chat</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-1.5 text-slate-500 font-bold uppercase text-[10px] mb-1">
                <Mail className="w-3.5 h-3.5 text-cyan-600" />
                <span>Direct Email</span>
              </div>
              <div className="font-mono font-bold text-indigo-950 dark:text-white">{specialist.email}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-1.5 text-slate-500 font-bold uppercase text-[10px] mb-1">
                <Phone className="w-3.5 h-3.5 text-cyan-600" />
                <span>Direct Line</span>
              </div>
              <div className="font-mono font-bold text-indigo-950 dark:text-white">
                {specialist.phone || "+27 82 555 0140"}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-1.5 text-slate-500 font-bold uppercase text-[10px] mb-1">
                <Clock className="w-3.5 h-3.5 text-cyan-600" />
                <span>Availability &amp; SLA</span>
              </div>
              <div className="font-semibold text-indigo-950 dark:text-white">
                {specialist.availability || "Mon–Fri 07:30–17:00 SAST"}
              </div>
            </div>
          </div>

          {specialist.notes && (
            <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-950 dark:text-slate-200 leading-relaxed">
              {specialist.notes}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
