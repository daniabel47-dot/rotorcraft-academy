"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { UserManager } from "@/lib/userManager";
import { AddUsersPermissionRequestsBanner } from "@/components/ato/AddUsersPermissionRequestsBanner";
import { UserProfile, SubjectCode, UserAccessStatus } from "@/types";
import { 
  Building2, 
  ShieldCheck, 
  Users, 
  Sparkles, 
  Lock, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  Phone, 
  Mail, 
  Edit3, 
  Save, 
  RotateCcw, 
  BookOpen, 
  PlusCircle, 
  AlertTriangle, 
  Key, 
  Check, 
  ChevronRight, 
  Plane, 
  Layers, 
  CreditCard,
  UserCheck,
  Compass,
  Send
} from "lucide-react";

const ALL_PPLH_SUBJECTS: { code: SubjectCode; name: string; shortName: string; desc: string }[] = [
  { code: "POF_H", name: "Principles of Flight — Helicopter", shortName: "Principles of Flight", desc: "Rotor aerodynamics, translational lift, autorotation, VRS & flight limits" },
  { code: "ATG_H", name: "Aircraft Technical General (Helicopter)", shortName: "Aircraft Technical", desc: "Turboshaft & piston engines, transmission, flight controls & systems" },
  { code: "FPP_H", name: "Flight Performance & Planning (Helicopter)", shortName: "Flight Planning", desc: "Density altitude, hover in/out of ground effect (HIGE/HOGE), weight & balance" },
  { code: "ALW_H", name: "Air Law & Operational Procedures", shortName: "Air Law", desc: "SACAA CAR/CATS Part 61 & Part 91 regulations, airspace & minimums" },
  { code: "MET_H", name: "Meteorology", shortName: "Meteorology", desc: "Synoptic charts, highveld thunderstorms, coastal fog & wind shear" },
  { code: "HP_H", name: "Human Performance & Limitations", shortName: "Human Performance", desc: "Aviation physiology, hypoxia, spatial disorientation & CRM" },
  { code: "NAV_H", name: "Navigation & Flight Planning", shortName: "Navigation", desc: "Dead reckoning, 1:500k chart plotting, magnetic variation & VOR/GPS" },
  { code: "COM_H", name: "Radiotelephony & Communications (Coming Soon)", shortName: "Radio Comms (Coming Soon)", desc: "Coming soon — resources in preparation" },
];

const EXTENSION_PERIODS = [
  { label: "+30 Days (1 Month)", days: 30 },
  { label: "+90 Days (3 Months)", days: 90 },
  { label: "+180 Days (6 Months)", days: 180 },
  { label: "+365 Days (12 Months)", days: 365 },
  { label: "Perpetual Pass (Unlimited)", days: -1 },
];

export default function AtoAccountPage() {
  const [activeAto, setActiveAto] = useState<UserProfile>(() => UserManager.getActiveAtoUser());
  const [seatStats, setSeatStats] = useState(() => UserManager.getAtoSeatStats());
  const [activeTab, setActiveTab] = useState<"DETAILS" | "MEMBERSHIPS" | "SUBJECT_REGISTER" | "SEATS" | "SECURITY">("DETAILS");
  const [cadets, setCadets] = useState<UserProfile[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Seat Increase Form States
  const [reqStudentSeats, setReqStudentSeats] = useState<number>(10);
  const [reqAtoSeats, setReqAtoSeats] = useState<number>(5);
  const [reqReason, setReqReason] = useState<string>("");
  const [isRequestingSeats, setIsRequestingSeats] = useState<boolean>(false);

  // Flight School Profile Form States
  const [flightSchoolName, setFlightSchoolName] = useState(activeAto.flightSchool || activeAto.ato_name || "");
  const [atoNumber, setAtoNumber] = useState(activeAto.ato_id || "ATO 0184");
  const [cfiName, setCfiName] = useState(activeAto.name || "");
  const [cfiLicense, setCfiLicense] = useState(activeAto.cfiLicenseNumber || "SACAA-CPL-H-048911");
  const [email, setEmail] = useState(activeAto.email || "");
  const [phone, setPhone] = useState(activeAto.phone || "");
  const [airfield, setAirfield] = useState(activeAto.operatingAirfield || "Wonderboom National Airport (FAWB)");
  const [fleet, setFleet] = useState(activeAto.primaryHelicopter || "Robinson R44 Raven II, Guimbal Cabri G2");
  const [bio, setBio] = useState(activeAto.bio || "");

  // Subject Register Management States
  const [selectedCadetId, setSelectedCadetId] = useState<string>("");
  const [cadetSubjects, setCadetSubjects] = useState<SubjectCode[]>([]);

  // Extension Modal / Selector State
  const [selectedExtensionCadetId, setSelectedExtensionCadetId] = useState<string | null>(null);
  const [extensionPeriodDays, setExtensionPeriodDays] = useState<number>(30);

  const isSuperAto = UserManager.isSuperAto(activeAto);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const syncData = () => {
    const ato = UserManager.getActiveAtoUser();
    setActiveAto(ato);
    setSeatStats(UserManager.getAtoSeatStats(ato));
    setFlightSchoolName(ato.flightSchool || ato.ato_name || "");
    setAtoNumber(ato.ato_id || "ATO 0184");
    setCfiName(ato.name || "");
    setCfiLicense(ato.cfiLicenseNumber || "SACAA-CPL-H-048911");
    setEmail(ato.email || "");
    setPhone(ato.phone || "");
    setAirfield(ato.operatingAirfield || "Wonderboom National Airport (FAWB)");
    setFleet(ato.primaryHelicopter || "Robinson R44 Raven II, Guimbal Cabri G2");
    setBio(ato.bio || "");

    const enrolled = UserManager.getStudentsForAto(ato);
    setCadets(enrolled);

    if (enrolled.length > 0 && !selectedCadetId) {
      setSelectedCadetId(enrolled[0].id);
      setCadetSubjects(enrolled[0].assignedSubjects || ALL_PPLH_SUBJECTS.map((s) => s.code));
    }
  };

  useEffect(() => {
    syncData();
    window.addEventListener("rotorcraft_users_updated", syncData);
    window.addEventListener("rotorcraft_profile_updated", syncData);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", syncData);
      window.removeEventListener("rotorcraft_profile_updated", syncData);
    };
  }, []);

  // When selected student changes, sync their assigned subjects
  useEffect(() => {
    if (selectedCadetId) {
      const match = cadets.find((c) => c.id === selectedCadetId);
      if (match) {
        setCadetSubjects(match.assignedSubjects || ALL_PPLH_SUBJECTS.map((s) => s.code));
      }
    }
  }, [selectedCadetId, cadets]);

  const handleSaveAtoDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAto) {
      showToast("Access Restricted: Super ATO elevation required to modify flight school credentials.");
      return;
    }

    try {
      UserManager.updateUser(activeAto.id, {
        name: cfiName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        flightSchool: flightSchoolName.trim(),
        ato_name: flightSchoolName.trim().replace(/\s*\[.*\]$/, ""),
        ato_id: atoNumber.trim(),
        cfiLicenseNumber: cfiLicense.trim(),
        operatingAirfield: airfield.trim(),
        primaryHelicopter: fleet.trim(),
        bio: bio.trim(),
      });
      showToast("ATO Flight School credentials saved successfully.");
    } catch (err: any) {
      showToast(err.message || "Failed to save profile changes.");
    }
  };

  const handleExtendCadetMembership = (cadetId: string, daysToAdd: number) => {
    if (!isSuperAto) {
      showToast("Access Restricted: Super ATO elevation required to extend student memberships.");
      return;
    }

    const cadet = cadets.find((c) => c.id === cadetId);
    if (!cadet) return;

    let newExpiresAt: string;
    let accessUntilRevoked = false;

    if (daysToAdd === -1) {
      // Perpetual
      newExpiresAt = "2099-12-31T23:59:59Z";
      accessUntilRevoked = true;
    } else {
      const currentExpiry = new Date(cadet.access_expires_at).getTime();
      const baseTime = currentExpiry > Date.now() ? currentExpiry : Date.now();
      newExpiresAt = new Date(baseTime + daysToAdd * 86400000).toISOString();
    }

    UserManager.updateUser(cadetId, {
      access_expires_at: newExpiresAt,
      access_until_revoked: accessUntilRevoked,
      status: "ACTIVE",
    });

    const periodLabel = daysToAdd === -1 ? "Perpetual Unlimited" : `+${daysToAdd} days`;
    showToast(`Extended ${cadet.name}'s pass (${periodLabel}). Account active.`);
    setSelectedExtensionCadetId(null);
  };

  const handleBulkExtendAll = (daysToAdd: number) => {
    if (!isSuperAto) {
      showToast("Access Restricted: Super ATO elevation required for bulk extensions.");
      return;
    }

    cadets.forEach((cadet) => {
      const currentExpiry = new Date(cadet.access_expires_at).getTime();
      const baseTime = currentExpiry > Date.now() ? currentExpiry : Date.now();
      const newExpiresAt = new Date(baseTime + daysToAdd * 86400000).toISOString();
      UserManager.updateUser(cadet.id, {
        access_expires_at: newExpiresAt,
        status: "ACTIVE",
      });
    });

    showToast(`Bulk extension applied: +${daysToAdd} days added to all ${cadets.length} cadets.`);
  };

  const handleRequestSeats = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqReason.trim()) {
      showToast("Please provide an operational reason for the seat increase request.");
      return;
    }
    setIsRequestingSeats(true);
    setTimeout(() => {
      UserManager.requestSeatIncrease(activeAto.id, reqStudentSeats, reqAtoSeats, reqReason);
      setIsRequestingSeats(false);
      syncData();
      showToast(`Seat increase request (+${reqStudentSeats} Student, +${reqAtoSeats} ATO seats) submitted to Rotorcraft Superadmin.`);
    }, 600);
  };

  const handleToggleSubject = (code: SubjectCode) => {
    if (!isSuperAto) {
      showToast("Access Restricted: Super ATO elevation required to modify subject registers.");
      return;
    }

    setCadetSubjects((prev) => {
      if (prev.includes(code)) {
        if (prev.length <= 1) {
          showToast("At least 1 subject must remain active in the student's syllabus.");
          return prev;
        }
        return prev.filter((c) => c !== code);
      } else {
        return [...prev, code];
      }
    });
  };

  const handleSaveSubjectRegister = () => {
    if (!isSuperAto) {
      showToast("Access Restricted: Super ATO elevation required to modify subject registers.");
      return;
    }

    if (!selectedCadetId) return;
    const cadet = cadets.find((c) => c.id === selectedCadetId);
    if (!cadet) return;

    UserManager.updateUser(selectedCadetId, {
      assignedSubjects: cadetSubjects,
    });

    showToast(`Subject register updated for ${cadet.name} (${cadetSubjects.length} of 8 subjects active).`);
  };

  const calculateDaysRemaining = (isoDate: string, untilRevoked?: boolean): number => {
    if (untilRevoked) return 999;
    const diff = new Date(isoDate).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const selectedCadet = cadets.find((c) => c.id === selectedCadetId);

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-indigo-950 text-white border border-indigo-700/80 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="max-w-6xl mx-auto space-y-6">
        <AddUsersPermissionRequestsBanner
          actor={activeAto}
          onResolved={() => {
            const refreshed = UserManager.getActiveAtoUser();
            setActiveAto(refreshed);
            setSeatStats(UserManager.getAtoSeatStats(refreshed));
          }}
        />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                Approved Training Organization (ATO)
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-mono text-slate-500">{activeAto.ato_id || "ATO 0184"}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1 flex items-center gap-2.5">
              <span>{flightSchoolName || "Flight School Profile"}</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Flight academy accreditation governance, membership extensions, and student syllabus subject registration.
            </p>
          </div>

          {/* Super ATO Elevation Status Badge */}
          <div className="flex items-center gap-3">
            {isSuperAto ? (
              <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500/15 to-yellow-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 shadow-xs">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-500">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold font-mono uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    Super ATO Active
                  </div>
                  <div className="text-[10px] text-slate-600 dark:text-slate-300">
                    Elevated permissions enabled by Super Admin
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 shadow-xs">
                <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold font-mono uppercase tracking-wider text-slate-500">
                    Standard ATO Mode
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Super ATO features locked by Admin
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Super ATO Information & Elevation Banner */}
        {!isSuperAto ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold">Super ATO Elevation Required for Sensitive Modifications</div>
              <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                Editing your official flight school accreditation details, extending student ground school memberships, and modifying individual student subject registers are restricted in standard ATO mode. A Rotorcraft Academy Super Admin can toggle your account to <span className="font-semibold text-amber-600 dark:text-amber-400">Super ATO</span> via the Super Admin Console.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-900 dark:text-cyan-200 text-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-cyan-500 flex-shrink-0" />
              <span className="text-[11px]">
                <strong className="font-semibold">Super ATO Authority:</strong> You possess full authority to update flight school credentials, grant license day extensions, and configure custom subject registers for your cohort.
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40 uppercase whitespace-nowrap">
              Admin Authorized
            </span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("DETAILS")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "DETAILS"
                ? "bg-indigo-900 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Flight School Details</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("MEMBERSHIPS")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "MEMBERSHIPS"
                ? "bg-indigo-900 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Extend Memberships ({cadets.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("SUBJECT_REGISTER")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "SUBJECT_REGISTER"
                ? "bg-indigo-900 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Student Subject Register</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("SEATS")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "SEATS"
                ? "bg-indigo-900 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Seat Allocation &amp; Quotas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("SECURITY")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "SECURITY"
                ? "bg-indigo-900 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Account Security</span>
          </button>
        </div>

        {/* TAB 1: FLIGHT SCHOOL DETAILS */}
        {activeTab === "DETAILS" && (
          <form onSubmit={handleSaveAtoDetails} className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-cyan-600" />
                    <span>ATO Institutional Credentials & Accreditation</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Official flight training organization parameters recorded on SACAA CAR Part 61 audit logs.
                  </p>
                </div>
                {!isSuperAto && (
                  <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-slate-400" /> Read-only Mode
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Flight School Official Name
                  </label>
                  <input
                    type="text"
                    value={flightSchoolName}
                    onChange={(e) => setFlightSchoolName(e.target.value)}
                    disabled={!isSuperAto}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    SACAA ATO Accreditation Number
                  </label>
                  <input
                    type="text"
                    value={atoNumber}
                    onChange={(e) => setAtoNumber(e.target.value)}
                    disabled={!isSuperAto}
                    placeholder="e.g. ATO 0184"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Chief Flight Instructor (CFI) / Manager Name
                  </label>
                  <input
                    type="text"
                    value={cfiName}
                    onChange={(e) => setCfiName(e.target.value)}
                    disabled={!isSuperAto}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    CFI Pilot License / SACAA Instructor Number
                  </label>
                  <input
                    type="text"
                    value={cfiLicense}
                    onChange={(e) => setCfiLicense(e.target.value)}
                    disabled={!isSuperAto}
                    placeholder="e.g. SACAA-CPL-H-048911"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    CFI Direct Contact Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={!isSuperAto}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Operations Contact Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={!isSuperAto}
                    placeholder="+27 82 000 0000"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Home Base Airfield / Operating Hangar
                  </label>
                  <input
                    type="text"
                    value={airfield}
                    onChange={(e) => setAirfield(e.target.value)}
                    disabled={!isSuperAto}
                    placeholder="e.g. Wonderboom National Airport (FAWB)"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Primary Helicopter Training Fleet
                  </label>
                  <input
                    type="text"
                    value={fleet}
                    onChange={(e) => setFleet(e.target.value)}
                    disabled={!isSuperAto}
                    placeholder="e.g. Robinson R44 Raven II, Guimbal Cabri G2, Bell 206"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Flight School Ground School Philosophy & Student Notes
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  disabled={!isSuperAto}
                  placeholder="Outline your flight school's theoretical ground school syllabus goals, pass mark expectations, and rotorcraft training methodology..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-500">
                  {isSuperAto ? "Changes will update across all student and instructor clearance reports." : "Super ATO privileges are required to save changes."}
                </span>

                <button
                  type="submit"
                  disabled={!isSuperAto}
                  className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Flight School Changes</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* TAB 2: EXTEND MEMBERSHIPS */}
        {activeTab === "MEMBERSHIPS" && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-cyan-600" />
                    <span>Student Pass Extensions & Ground Validity</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Grant extra ground school exam and tutor days to your enrolled cadets.
                  </p>
                </div>

                {isSuperAto && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleBulkExtendAll(30)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-300 border border-indigo-700/80 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Bulk +30d All Students</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Students Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Student Pilot</th>
                      <th className="py-3 px-3">SPL License #</th>
                      <th className="py-3 px-3">Pass Status</th>
                      <th className="py-3 px-3">Days Remaining</th>
                      <th className="py-3 px-4 text-right">Extend Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {cadets.map((cadet) => {
                      const days = calculateDaysRemaining(cadet.access_expires_at, cadet.access_until_revoked);
                      const isPaused = cadet.status === "PAUSED" || days <= 0;
                      const isExpiring = days <= 10 && days > 0;

                      return (
                        <tr key={cadet.id} className="hover:bg-slate-50 dark:hover:bg-slate-850/50 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-500 flex items-center justify-center font-bold text-[10px]">
                                {cadet.avatarInitials || "CD"}
                              </div>
                              <span>{cadet.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 pl-8">{cadet.email}</div>
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400">
                            {cadet.splNumber || "SACAA-SPL-PENDING"}
                          </td>
                          <td className="py-3 px-3">
                            {isPaused ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                PAUSED (0d)
                              </span>
                            ) : isExpiring ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                EXPIRING ({days}d)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                ACTIVE
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {cadet.access_until_revoked ? "Unlimited" : `${days} days`}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {isSuperAto ? (
                              <div className="inline-flex items-center gap-1.5 justify-end">
                                <select
                                  aria-label={`Extend duration for ${cadet.name}`}
                                  value={selectedExtensionCadetId === cadet.id ? extensionPeriodDays : 30}
                                  onChange={(e) => {
                                    setSelectedExtensionCadetId(cadet.id);
                                    setExtensionPeriodDays(Number(e.target.value));
                                  }}
                                  className="text-[11px] px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                                >
                                  {EXTENSION_PERIODS.map((p) => (
                                    <option key={p.days} value={p.days}>
                                      {p.label}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const days = selectedExtensionCadetId === cadet.id ? extensionPeriodDays : 30;
                                    handleExtendCadetMembership(cadet.id, days);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] transition-colors flex items-center gap-1 cursor-pointer"
                                >
                                  <PlusCircle className="w-3 h-3" />
                                  <span>Apply</span>
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Super ATO locked</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: STUDENT SUBJECT REGISTER */}
        {activeTab === "SUBJECT_REGISTER" && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-cyan-600" />
                  <span>SACAA 8-Subject Syllabus Registration Matrix</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Configure which SACAA theoretical examinations each student is actively preparing for. When subjects are turned off, they are hidden from the student's mock exams and test dashboard.
                </p>
              </div>

              {/* Student Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <label htmlFor="cadet-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Selected Student Pilot:
                  </label>
                  <select
                    id="cadet-select"
                    value={selectedCadetId}
                    onChange={(e) => setSelectedCadetId(e.target.value)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    {cadets.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.splNumber || "SPL Pending"})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Preset Filters */}
                {isSuperAto && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCadetSubjects(ALL_PPLH_SUBJECTS.map((s) => s.code))}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 transition-colors"
                    >
                      All 8 Subjects
                    </button>
                    <button
                      type="button"
                      onClick={() => setCadetSubjects(["POF_H", "ATG_H", "ALW_H"])}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 transition-colors"
                    >
                      Phase 1 (POF, ATG, ALW)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCadetSubjects(["MET_H", "NAV_H", "FPP_H", "HP_H", "COM_H"])}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 transition-colors"
                    >
                      Phase 2 (Ops & Planning)
                    </button>
                  </div>
                )}
              </div>

              {/* 8 Subjects Checkbox Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {ALL_PPLH_SUBJECTS.map((sub) => {
                  const isChecked = cadetSubjects.includes(sub.code);

                  return (
                    <div
                      key={sub.code}
                      onClick={() => isSuperAto && handleToggleSubject(sub.code)}
                      className={`p-3.5 rounded-xl border transition-all flex items-start gap-3 select-none ${
                        !isSuperAto ? "cursor-not-allowed opacity-80" : "cursor-pointer hover:border-cyan-500/80"
                      } ${
                        isChecked
                          ? "bg-cyan-50/50 dark:bg-cyan-950/20 border-cyan-400 dark:border-cyan-600"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-60"
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
                        isChecked
                          ? "bg-cyan-600 text-white"
                          : "border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800"
                      }`}>
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">
                            {sub.name}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {sub.code}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                          {sub.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Save Subject Register Button */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-bold text-slate-900 dark:text-white">{cadetSubjects.length} of 8</span> SACAA subjects registered for <strong className="text-cyan-600 dark:text-cyan-400">{selectedCadet?.name}</strong>.
                </div>

                <button
                  type="button"
                  onClick={handleSaveSubjectRegister}
                  disabled={!isSuperAto}
                  className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Student Subject Register</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SEATS ALLOCATION & QUOTAS */}
        {activeTab === "SEATS" && (
          <div className="space-y-6">
            {/* Seat Metrics Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Dedicated Student Seats Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 flex items-center justify-center font-bold">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        Dedicated Student Seats
                      </h3>
                      <p className="text-[11px] text-slate-500 font-mono">
                        PPL(H) theoretical ground school candidates
                      </p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                    seatStats.isStudentSeatLimitReached
                      ? "bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                      : "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                  }`}>
                    {seatStats.isStudentSeatLimitReached ? "Capacity Reached" : `${seatStats.studentSeatsAvailable} Available`}
                  </span>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-black text-slate-900 dark:text-white font-mono">
                      {seatStats.studentSeatsUsed}
                      <span className="text-base text-slate-400 font-normal"> / {seatStats.studentSeatsTotal}</span>
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      {Math.round((seatStats.studentSeatsUsed / (seatStats.studentSeatsTotal || 1)) * 100)}% utilized
                    </span>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        seatStats.isStudentSeatLimitReached ? "bg-rose-500" : "bg-cyan-500"
                      }`}
                      style={{
                        width: `${Math.min(100, (seatStats.studentSeatsUsed / (seatStats.studentSeatsTotal || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                  Each enrolled student utilizes 1 dedicated student seat. When your student cohort reaches maximum capacity, request a student seat increase from Rotorcraft Superadmin.
                </p>
              </div>

              {/* Other ATO Staff / Instructor Seats Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        Other ATO Staff / Flight Instructors
                      </h3>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Flight instructors, CFIs, and ATO managers (Default: 20)
                      </p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                    seatStats.isAtoSeatLimitReached
                      ? "bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                      : "bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800"
                  }`}>
                    {seatStats.isAtoSeatLimitReached ? "ATO Limit Reached" : `${seatStats.atoSeatsAvailable} Available (Max 20)`}
                  </span>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-black text-slate-900 dark:text-white font-mono">
                      {seatStats.atoSeatsUsed}
                      <span className="text-base text-slate-400 font-normal"> / {seatStats.atoSeatsTotal}</span>
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      {Math.round((seatStats.atoSeatsUsed / (seatStats.atoSeatsTotal || 1)) * 100)}% utilized
                    </span>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        seatStats.isAtoSeatLimitReached ? "bg-rose-500" : "bg-indigo-500"
                      }`}
                      style={{
                        width: `${Math.min(100, (seatStats.atoSeatsUsed / (seatStats.atoSeatsTotal || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                  By default, flight schools can add up to <strong>20 other ATO staff members</strong> (flight instructors, grade II/III instructors, ground school evaluators). ATO quota increases are governed by Rotorcraft Superadmin.
                </p>
              </div>
            </div>

            {/* Superadmin Quota Governance Policy Banner */}
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Lock className="w-4 h-4" />
              </div>
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-slate-900 dark:text-white">
                  Rotorcraft Academy Superadmin Seat Governance Policy
                </h4>
                <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                  To maintain strict regulatory compliance with SACAA CAR Part 61 ground school training organizations, seat quota expansions cannot be self-provisioned. All requests for additional dedicated student seats or ATO instructor profiles must be submitted to and approved by the <strong>Rotorcraft Superadmin</strong>.
                </p>
              </div>
            </div>

            {/* Pending Seat Increase Request Status (if any) */}
            {activeAto.seat_increase_status === "PENDING" && (
              <div className="p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs space-y-3 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-sm">Seat Quota Increase Request Under Review</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-700 dark:text-amber-300 uppercase">
                    Pending Superadmin Approval
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-amber-500/20 font-mono text-[11px]">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Requested Students</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      +{activeAto.seat_increase_student_seats || 0} Seats
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Requested ATO Staff</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      +{activeAto.seat_increase_ato_seats || 0} Seats
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Submitted At</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {activeAto.seat_increase_requested_at
                        ? new Date(activeAto.seat_increase_requested_at).toLocaleDateString()
                        : "Recently"}
                    </span>
                  </div>
                </div>

                {activeAto.seat_increase_reason && (
                  <div className="text-[11px] text-slate-700 dark:text-slate-300 italic bg-amber-50/50 dark:bg-amber-950/30 p-2.5 rounded-lg border border-amber-200 dark:border-amber-900">
                    &quot;{activeAto.seat_increase_reason}&quot;
                  </div>
                )}

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Rotorcraft Superadmin has been notified and will review your institution&apos;s request in the Operations Console.
                </p>
              </div>
            )}

            {/* Approved notification if recent */}
            {activeAto.seat_increase_status === "APPROVED" && (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between gap-3 animate-fadeIn">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  <div>
                    <span className="font-bold">Recent Seat Increase Approved by Superadmin</span>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Approved on {activeAto.seat_increase_approved_at ? new Date(activeAto.seat_increase_approved_at).toLocaleDateString() : "recently"} by {activeAto.seat_increase_approved_by || "Rotorcraft Superadmin"}.
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 uppercase">
                  Active Quotas Updated
                </span>
              </div>
            )}

            {/* Rejected notification if recent */}
            {activeAto.seat_increase_status === "REJECTED" && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-3 animate-fadeIn">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                  <div>
                    <span className="font-bold">Previous Seat Increase Request Declined</span>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Reason: {activeAto.seat_increase_rejected_reason || "Seat quota ceiling reached for current training package."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Request Seat Increase Form */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <Send className="w-4 h-4 text-cyan-600" />
                    <span>Request Seat Quota Increase from Rotorcraft Superadmin</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Submit institutional requirements for additional student candidate passes or instructor seats.
                  </p>
                </div>
              </div>

              <form onSubmit={handleRequestSeats} className="space-y-4 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Additional Student Seats
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={reqStudentSeats}
                      onChange={(e) => setReqStudentSeats(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full text-xs font-mono px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      required
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Current student seats: {seatStats.studentSeatsTotal} (New total will be {seatStats.studentSeatsTotal + reqStudentSeats})
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Additional Other ATO Staff / Instructor Seats
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={reqAtoSeats}
                      onChange={(e) => setReqAtoSeats(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full text-xs font-mono px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      required
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Current ATO staff seats: {seatStats.atoSeatsTotal} (Default 20)
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Operational Justification &amp; Intake Details <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={reqReason}
                    onChange={(e) => setReqReason(e.target.value)}
                    placeholder="e.g. New cohort intake starting next month, enrolling 8 full-time PPL(H) students and onboarding 2 Grade II flight instructors."
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    required
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-slate-500">
                    Requests are immediately routed to Super Admin in Rotorcraft Operations HQ.
                  </span>
                  <button
                    type="submit"
                    disabled={isRequestingSeats || (reqStudentSeats === 0 && reqAtoSeats === 0)}
                    className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isRequestingSeats ? "Submitting Request..." : "Submit Request to Superadmin"}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Currently Provisioned ATO Staff List */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-600" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Flight School Instructors &amp; ATO Staff Roster ({seatStats.allAtoStaff.length} of {seatStats.atoSeatsTotal})
                  </h3>
                </div>
                <span className="text-xs text-slate-500 font-mono">
                  {seatStats.atoSeatsAvailable} seats remaining
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {seatStats.allAtoStaff.map((staff) => {
                  const isPrimary = staff.id === activeAto.id;
                  return (
                    <div key={staff.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center">
                          {staff.avatarInitials || staff.name?.slice(0, 2).toUpperCase() || "AT"}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-white">{staff.name}</span>
                            {isPrimary && (
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300">
                                Current Active Account
                              </span>
                            )}
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              ATO_MANAGER
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {staff.email} • {UserManager.canUserAddUsers(staff) ? "Can add users" : "Cant add users"} • {staff.cfiLicenseNumber || "SACAA-CPL-H"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isSuperAto && !isPrimary && (
                          <button
                            type="button"
                            onClick={() => {
                              if (UserManager.canUserAddUsers(staff)) {
                                UserManager.updateUser(staff.id, { canAddUsers: false });
                                showToast(`Revoked 'Can add users' permission for ${staff.name}.`);
                              } else {
                                UserManager.approveAddUsersPermission(staff.id, activeAto);
                                showToast(`Granted 'Can add users' permission to ${staff.name}.`);
                              }
                              setSeatStats(UserManager.getAtoSeatStats(activeAto));
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              UserManager.canUserAddUsers(staff)
                                ? "border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                                : "border-emerald-300 dark:border-emerald-800 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                            }`}
                          >
                            {UserManager.canUserAddUsers(staff) ? "Revoke Add-Users" : "Grant Add-Users"}
                          </button>
                        )}
                        <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {staff.status || "ACTIVE"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SECURITY */}
        {activeTab === "SECURITY" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-cyan-600" />
                <span>ATO Authentication Credentials & Governance</span>
              </h2>
              <p className="text-xs text-slate-500">
                Flight school supervisor access keys and SACAA audit session protection.
              </p>
            </div>

            <div className="space-y-4 max-w-xl">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Registered CFI Email:</span>
                  <span className="font-mono text-cyan-600 dark:text-cyan-400">{activeAto.email}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Initial Generated Password:</span>
                  <span className="font-mono text-slate-600 dark:text-slate-400">{activeAto.initialPassword || "Rotorcraft2026!"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Super ATO Elevation:</span>
                  <span className={`font-mono font-bold ${isSuperAto ? "text-amber-500" : "text-slate-400"}`}>
                    {isSuperAto ? "ENABLED (Admin Authorized)" : "DISABLED"}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/60 text-xs text-indigo-950 dark:text-indigo-200 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-cyan-600" />
                  <span>SACAA CAR Part 61 Chief Flight Instructor Authority</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                  Clearance certificates signed off by this account carry legal regulatory weight for SACAA theoretical examination verification.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
