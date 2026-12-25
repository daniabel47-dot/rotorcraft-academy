"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import {
  SchoolManager,
  SCHOOLS_UPDATED_EVENT,
  extractSchoolParts,
  formatSchoolDisplayName,
  isSchoolNameMatch,
} from "@/lib/schoolManager";
import { AddUsersPermissionRequestsBanner } from "@/components/ato/AddUsersPermissionRequestsBanner";
import { CertificateBrandingPanel } from "@/components/ato/CertificateBrandingPanel";
import { ThemeToggle } from "@/components/ThemeToggle";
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
  Send,
  Briefcase,
  MapPin,
  User,
  Eye,
  EyeOff,
  Sun,
  Palette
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

function resolveInitialFormValues(ato: UserProfile) {
  const rawSchool = (ato.flightSchool || ato.ato_name || "").trim();
  const parsedSchool = extractSchoolParts(rawSchool);
  const matchedSchool = rawSchool
    ? SchoolManager.findSchoolByName(rawSchool)
    : undefined;

  return {
    flightSchoolName: parsedSchool.name || matchedSchool?.name || "",
    atoNumber: ato.ato_id || parsedSchool.atoNumber || matchedSchool?.atoNumber || "",
    cfiName: ato.name || "",
    companyTitle: ato.companyTitle || "",
    cfiLicense: ato.cfiLicenseNumber || "",
    email: ato.email || "",
    phone: ato.phone || matchedSchool?.contactPhone || "",
    airfield: ato.operatingAirfield || matchedSchool?.operatingAirfield || "",
    location: ato.location || matchedSchool?.location || "",
    fleet: ato.primaryHelicopter || "",
    bio: ato.bio || matchedSchool?.notes || "",
  };
}

export default function AtoAccountPage() {
  const [activeAto, setActiveAto] = useState<UserProfile>(() => UserManager.getActiveAtoUser());
  const [seatStats, setSeatStats] = useState(() => UserManager.getAtoSeatStats());
  const [activeTab, setActiveTab] = useState<"DETAILS" | "MEMBERSHIPS" | "SUBJECT_REGISTER" | "SEATS" | "BRANDING" | "SECURITY">("DETAILS");
  useEffect(() => {
    if (typeof window !== "undefined") {
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (tabParam === "BRANDING" || tabParam === "SEATS" || tabParam === "MEMBERSHIPS" || tabParam === "SUBJECT_REGISTER" || tabParam === "SECURITY") {
        setActiveTab(tabParam);
      }
    }
  }, []);
  const [cadets, setCadets] = useState<UserProfile[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Seat Increase Form States
  const [reqStudentSeats, setReqStudentSeats] = useState<number>(10);
  const [reqAtoSeats, setReqAtoSeats] = useState<number>(5);
  const [reqReason, setReqReason] = useState<string>("");
  const [isRequestingSeats, setIsRequestingSeats] = useState<boolean>(false);

  // Flight School & Personal Profile Form States
  const initialForm = resolveInitialFormValues(activeAto);
  const [flightSchoolName, setFlightSchoolName] = useState(initialForm.flightSchoolName);
  const [atoNumber, setAtoNumber] = useState(initialForm.atoNumber);
  const [cfiName, setCfiName] = useState(initialForm.cfiName);
  const [companyTitle, setCompanyTitle] = useState(initialForm.companyTitle);
  const [cfiLicense, setCfiLicense] = useState(initialForm.cfiLicense);
  const [email, setEmail] = useState(initialForm.email);
  const [phone, setPhone] = useState(initialForm.phone);
  const [airfield, setAirfield] = useState(initialForm.airfield);
  const [location, setLocation] = useState(initialForm.location);
  const [fleet, setFleet] = useState(initialForm.fleet);
  const [bio, setBio] = useState(initialForm.bio);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [isFormDirty, setIsFormDirty] = useState(false);
  const isFormDirtyRef = useRef(false);

  // Password Update States
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Subject Register Management States
  const [selectedCadetId, setSelectedCadetId] = useState<string>("");
  const [cadetSubjects, setCadetSubjects] = useState<SubjectCode[]>([]);

  // Extension Modal / Selector State
  const [selectedExtensionCadetId, setSelectedExtensionCadetId] = useState<string | null>(null);
  const [extensionPeriodDays, setExtensionPeriodDays] = useState<number>(30);

  const isSuperAto = UserManager.isSuperAto(activeAto);

  const markFormDirty = () => {
    isFormDirtyRef.current = true;
    setIsFormDirty(true);
    setDetailsError(null);
  };

  const applyFormFromAto = (ato: UserProfile) => {
    const vals = resolveInitialFormValues(ato);
    setFlightSchoolName(vals.flightSchoolName);
    setAtoNumber(vals.atoNumber);
    setCfiName(vals.cfiName);
    setCompanyTitle(vals.companyTitle);
    setCfiLicense(vals.cfiLicense);
    setEmail(vals.email);
    setPhone(vals.phone);
    setAirfield(vals.airfield);
    setLocation(vals.location);
    setFleet(vals.fleet);
    setBio(vals.bio);
    isFormDirtyRef.current = false;
    setIsFormDirty(false);
    setDetailsError(null);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const syncData = (forceResetForm = false) => {
    const ato = UserManager.getActiveAtoUser();
    setActiveAto(ato);
    setSeatStats(UserManager.getAtoSeatStats(ato));

    if (forceResetForm || !isFormDirtyRef.current) {
      applyFormFromAto(ato);
    }

    const enrolled = UserManager.getStudentsForAto(ato);
    setCadets(enrolled);

    if (enrolled.length > 0 && !selectedCadetId) {
      setSelectedCadetId(enrolled[0].id);
      setCadetSubjects(enrolled[0].assignedSubjects || ALL_PPLH_SUBJECTS.map((s) => s.code));
    }
  };

  useEffect(() => {
    syncData(true);
    const onExternalUpdate = () => syncData(false);
    window.addEventListener("rotorcraft_users_updated", onExternalUpdate);
    window.addEventListener("rotorcraft_profile_updated", onExternalUpdate);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, onExternalUpdate);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", onExternalUpdate);
      window.removeEventListener("rotorcraft_profile_updated", onExternalUpdate);
      window.removeEventListener(SCHOOLS_UPDATED_EVENT, onExternalUpdate);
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

  const handleSaveAtoDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setDetailsError(null);

    const trimmedName = cfiName.trim();
    const trimmedEmail = email.trim();
    const cleanSchoolName = extractSchoolParts(flightSchoolName.trim()).name;
    const rawAtoNumber = atoNumber.trim();
    const formattedAtoNumber = rawAtoNumber
      ? /^ato\b/i.test(rawAtoNumber)
        ? rawAtoNumber.toUpperCase().replace(/\s+/g, " ")
        : `ATO ${rawAtoNumber.toUpperCase()}`
      : "";

    if (trimmedName.length < 2) {
      setDetailsError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setDetailsError("Please enter a valid contact email address.");
      return;
    }
    if (cleanSchoolName.length < 2) {
      setDetailsError("Please enter your company / flight school title (at least 2 characters).");
      return;
    }

    setIsSavingDetails(true);
    try {
      const previousSchoolRaw = (activeAto.flightSchool || activeAto.ato_name || "").trim();
      const previousAtoId = (activeAto.ato_id || "").trim();
      const previousAirfield = (activeAto.operatingAirfield || "").trim();
      const previousLocation = (activeAto.location || "").trim();

      // Locate existing registered school before mutating names
      const allSchools = SchoolManager.getAllSchools();
      const matchedSchool =
        (previousSchoolRaw ? SchoolManager.findSchoolByName(previousSchoolRaw) : undefined) ||
        (previousAtoId
          ? allSchools.find(
              (s) =>
                s.atoNumber &&
                s.atoNumber.trim().toLowerCase() === previousAtoId.toLowerCase()
            )
          : undefined);

      // Snapshot associated users before school rename so nobody gets orphaned
      const allUsersSnapshot = UserManager.getAllStoredUsers();
      const associatedUsersMap = new Map<string, UserProfile>();
      if (matchedSchool) {
        for (const u of SchoolManager.getUsersForSchool(matchedSchool, allUsersSnapshot).all) {
          associatedUsersMap.set(u.id, u);
        }
      }
      for (const s of UserManager.getStudentsForAto(activeAto)) {
        associatedUsersMap.set(s.id, s);
      }
      for (const u of allUsersSnapshot) {
        if (u.id === activeAto.id || u.role === "ADMIN") continue;
        const userSchool = (u.flightSchool || u.ato_name || "").trim();
        const matchesOldSchool =
          Boolean(previousSchoolRaw && userSchool && isSchoolNameMatch(userSchool, previousSchoolRaw)) ||
          Boolean(previousAtoId && u.ato_id && u.ato_id.trim().toLowerCase() === previousAtoId.toLowerCase());
        if (matchesOldSchool) {
          associatedUsersMap.set(u.id, u);
        }
      }

      const formattedDisplayName = formatSchoolDisplayName(
        cleanSchoolName,
        formattedAtoNumber || undefined
      );

      // Sync RegisteredSchool record if one exists for this ATO
      let syncedSchoolDisplayName = formattedDisplayName;
      let syncedAtoNumber = formattedAtoNumber;
      if (matchedSchool) {
        const schoolUpdateRes = await SchoolManager.updateSchool(matchedSchool.id, {
          name: cleanSchoolName,
          atoNumber: formattedAtoNumber || undefined,
          operatingAirfield: airfield.trim() || undefined,
          location: location.trim() || undefined,
          contactEmail: trimmedEmail,
          contactPhone: phone.trim() || undefined,
          notes: bio.trim() || undefined,
        });
        if (schoolUpdateRes.error) {
          setDetailsError(schoolUpdateRes.error);
          setIsSavingDetails(false);
          return;
        }
        if (schoolUpdateRes.school) {
          syncedSchoolDisplayName = schoolUpdateRes.school.displayName;
          syncedAtoNumber = schoolUpdateRes.school.atoNumber || "";
        }
      }

      // Update the active ATO user profile
      const updatedAto = UserManager.updateUser(
        activeAto.id,
        {
          name: trimmedName,
          companyTitle: companyTitle.trim() || undefined,
          email: trimmedEmail,
          phone: phone.trim() || undefined,
          flightSchool: syncedSchoolDisplayName,
          ato_name: cleanSchoolName,
          ato_id: syncedAtoNumber || undefined,
          cfiLicenseNumber: cfiLicense.trim() || undefined,
          operatingAirfield: airfield.trim() || undefined,
          location: location.trim() || undefined,
          primaryHelicopter: fleet.trim() || undefined,
          bio: bio.trim() || undefined,
        },
        activeAto
      );

      // Propagate school-level identity changes to associated students and sibling ATO staff
      const schoolIdentityChanged =
        syncedSchoolDisplayName !== previousSchoolRaw ||
        syncedAtoNumber !== previousAtoId ||
        airfield.trim() !== previousAirfield ||
        location.trim() !== previousLocation;

      if (schoolIdentityChanged) {
        associatedUsersMap.forEach((member) => {
          if (member.id === activeAto.id) return;
          const memberPatch: Partial<UserProfile> = {
            flightSchool: syncedSchoolDisplayName,
            ato_name: cleanSchoolName,
            ato_id: syncedAtoNumber || undefined,
          };
          if (member.role === "ATO_MANAGER") {
            if (airfield.trim()) memberPatch.operatingAirfield = airfield.trim();
            if (location.trim()) memberPatch.location = location.trim();
          }
          try {
            UserManager.updateUser(member.id, memberPatch, activeAto);
          } catch {
            // Skip individual propagation errors so primary save still succeeds
          }
        });
      }

      if (updatedAto) {
        ProfileManager.setActiveProfile(updatedAto);
      }

      syncData(true);
      showToast("Your ATO profile and flight school details have been saved.");
    } catch (err: any) {
      setDetailsError(err?.message || "Failed to save profile changes.");
      showToast(err?.message || "Failed to save profile changes.");
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    const actualCurrent = activeAto.password || activeAto.initialPassword || "Rotorcraft2026!";
    if (currentPassword !== actualCurrent) {
      setPasswordMsg({ type: "error", text: "Current password does not match system records." });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMsg({ type: "error", text: "New password must be at least 8 characters long." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "error", text: "New password and confirmation do not match." });
      return;
    }

    try {
      const updated = UserManager.updateUser(activeAto.id, { password: newPassword }, activeAto);
      if (updated) {
        ProfileManager.setActiveProfile(updated);
        setActiveAto(updated);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMsg({ type: "success", text: "Password updated successfully." });
      showToast("Your account password has been updated.");
    } catch (err: any) {
      setPasswordMsg({ type: "error", text: err?.message || "Failed to update password." });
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
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                Approved Training Organization (ATO)
              </span>
              {activeAto.ato_id && (
                <>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-mono text-slate-500">{activeAto.ato_id}</span>
                </>
              )}
              {activeAto.companyTitle && (
                <>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-medium text-indigo-600 dark:text-cyan-300">
                    {activeAto.companyTitle}
                  </span>
                </>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1 flex items-center gap-2.5">
              <span>{flightSchoolName || "Flight School Profile"}</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Manage your personal profile, company title, flight school accreditation details, student memberships, and syllabus registers.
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
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Standard ATO Mode
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Profile &amp; school details editable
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
              <div className="font-bold">Standard ATO Permissions</div>
              <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                You can freely edit your personal profile, company title, and flight school details below. Extending student ground school memberships and modifying individual student subject registers require <span className="font-semibold text-amber-600 dark:text-amber-400">Super ATO</span> elevation from a Rotorcraft Academy Super Admin.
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
            <span>Profile &amp; Flight School Details</span>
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
            onClick={() => setActiveTab("BRANDING")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "BRANDING"
                ? "bg-indigo-900 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Certificate Branding</span>
            {!seatStats.entitlements?.features.customCertificateBranding && (
              <Lock className="w-3 h-3 text-amber-500" />
            )}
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

        {/* CERTIFICATE BRANDING TAB (Flight School Pro & Academy Enterprise) */}
        {activeTab === "BRANDING" && (
          <CertificateBrandingPanel
            activeAto={activeAto}
            school={UserManager.getPackageContextForUser(activeAto).school}
            onSaved={(msg) => showToast(msg)}
          />
        )}

        {/* TAB 1: PROFILE & FLIGHT SCHOOL DETAILS */}
        {activeTab === "DETAILS" && (
          <form onSubmit={handleSaveAtoDetails} className="space-y-6">
            {detailsError && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                <span>{detailsError}</span>
              </div>
            )}

            {/* Display Appearance (Day / Night Mode) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-indigo-950/80 border border-amber-200/80 dark:border-indigo-800/80 text-amber-500 dark:text-cyan-400 flex items-center justify-center flex-shrink-0">
                  <Sun className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Display Appearance (Day / Night Mode)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Switch between bright Day Mode and low-glare Night Mode across your ATO portal.
                  </p>
                </div>
              </div>
              <div className="flex-shrink-0 self-start sm:self-center">
                <ThemeToggle variant="segmented" />
              </div>
            </div>

            {/* Personal & Role Information Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <User className="w-4 h-4 text-cyan-600" />
                    <span>Personal &amp; Role Information</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Your contact information, company title, and SACAA instructor credentials.
                  </p>
                </div>
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Edit3 className="w-3 h-3" /> Editable
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={cfiName}
                    onChange={(e) => {
                      setCfiName(e.target.value);
                      markFormDirty();
                    }}
                    placeholder="e.g. Capt. Sarah van der Merwe"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Company Title / Position
                  </label>
                  <div className="relative">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={companyTitle}
                      onChange={(e) => {
                        setCompanyTitle(e.target.value);
                        markFormDirty();
                      }}
                      placeholder="e.g. Chief Flight Instructor (CFI), Head of Training, Operations Manager"
                      className="w-full text-xs pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Direct Contact Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      markFormDirty();
                    }}
                    placeholder="e.g. cfi@flightschool.co.za"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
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
                    onChange={(e) => {
                      setPhone(e.target.value);
                      markFormDirty();
                    }}
                    placeholder="+27 82 000 0000"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pilot License / SACAA Instructor Number
                  </label>
                  <input
                    type="text"
                    value={cfiLicense}
                    onChange={(e) => {
                      setCfiLicense(e.target.value);
                      markFormDirty();
                    }}
                    placeholder="e.g. SACAA-CPL-H-048911"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>
            </div>

            {/* Company / Flight School Credentials Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-cyan-600" />
                    <span>Company &amp; Flight School Details</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Official flight training organization details synced across your student roster, clearance certificates, and school directory.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Company / Flight School Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={flightSchoolName}
                    onChange={(e) => {
                      setFlightSchoolName(e.target.value);
                      markFormDirty();
                    }}
                    placeholder="e.g. Henley Air Flight Training"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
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
                    onChange={(e) => {
                      setAtoNumber(e.target.value);
                      markFormDirty();
                    }}
                    placeholder="e.g. ATO 0184"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Home Base Airfield / Operating Hangar
                  </label>
                  <input
                    type="text"
                    value={airfield}
                    onChange={(e) => {
                      setAirfield(e.target.value);
                      markFormDirty();
                    }}
                    placeholder="e.g. Wonderboom National Airport (FAWB)"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    City / Region / Location
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => {
                        setLocation(e.target.value);
                        markFormDirty();
                      }}
                      placeholder="e.g. Johannesburg, Gauteng"
                      className="w-full text-xs pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Primary Helicopter Training Fleet
                  </label>
                  <input
                    type="text"
                    value={fleet}
                    onChange={(e) => {
                      setFleet(e.target.value);
                      markFormDirty();
                    }}
                    placeholder="e.g. Robinson R44 Raven II, Guimbal Cabri G2, Bell 206"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Flight School Ground School Philosophy &amp; Student Notes
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => {
                    setBio(e.target.value);
                    markFormDirty();
                  }}
                  placeholder="Outline your flight school's theoretical ground school syllabus goals, pass mark expectations, and rotorcraft training methodology..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-500">
                  {isFormDirty
                    ? "You have unsaved changes. Click Save Changes to apply across your portal and clearance reports."
                    : "Changes will sync across your profile, student roster, and clearance reports."}
                </span>

                <div className="flex items-center gap-2">
                  {isFormDirty && (
                    <button
                      type="button"
                      onClick={() => applyFormFromAto(activeAto)}
                      disabled={isSavingDetails}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={isSavingDetails}
                    className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSavingDetails ? "Saving Changes..." : "Save Changes"}</span>
                  </button>
                </div>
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
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-white">{staff.name}</span>
                            {isPrimary && (
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300">
                                Current Active Account
                              </span>
                            )}
                            {staff.companyTitle && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-cyan-300 border border-indigo-200/80 dark:border-indigo-800">
                                {staff.companyTitle}
                              </span>
                            )}
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              ATO_MANAGER
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {staff.email} • {UserManager.canUserAddUsers(staff) ? "Can add users" : "Cant add users"}
                            {staff.cfiLicenseNumber ? ` • ${staff.cfiLicenseNumber}` : ""}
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
                <span>ATO Authentication Credentials &amp; Governance</span>
              </h2>
              <p className="text-xs text-slate-500">
                Flight school supervisor access keys, password management, and SACAA audit session protection.
              </p>
            </div>

            <div className="space-y-6 max-w-xl">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Registered Login Email:</span>
                  <span className="font-mono text-cyan-600 dark:text-cyan-400">{activeAto.email}</span>
                </div>
                {activeAto.companyTitle && (
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Company Title:</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">{activeAto.companyTitle}</span>
                  </div>
                )}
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

              <form onSubmit={handleUpdatePassword} className="p-5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Change Account Password
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="text-[11px] font-medium text-slate-500 hover:text-cyan-600 flex items-center gap-1 cursor-pointer"
                  >
                    {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPasswords ? "Hide" : "Show"}</span>
                  </button>
                </div>

                {passwordMsg && (
                  <div
                    className={`p-3 rounded-lg text-xs font-medium ${
                      passwordMsg.type === "success"
                        ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                        : "bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300"
                    }`}
                  >
                    {passwordMsg.text}
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Current Password
                    </label>
                    <input
                      type={showPasswords ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      New Password (min 8 characters)
                    </label>
                    <input
                      type={showPasswords ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type={showPasswords ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>Update Password</span>
                </button>
              </form>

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
