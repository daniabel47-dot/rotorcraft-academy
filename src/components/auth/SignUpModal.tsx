"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { UserManager } from "@/lib/userManager";
import { SchoolManager } from "@/lib/schoolManager";
import { ProfileManager } from "@/lib/profileManager";
import { NewUserTourManager } from "@/lib/newUserTour";
import { 
  CheckCircle2, 
  Sparkles, 
  Building2, 
  GraduationCap, 
  ShieldCheck, 
  ArrowRight, 
  Lock, 
  Mail, 
  Key, 
  Eye, 
  EyeOff, 
  X, 
  Copy, 
  Check, 
  AlertCircle,
  HelpCircle,
  RefreshCw,
  Award,
  Users,
  Compass,
  Send,
  Clock
} from "lucide-react";
import { AdminNotificationManager } from "@/lib/adminNotifications";

import { LOGIN_ONLY_PUBLIC_MODE } from "@/lib/siteMode";

export interface SignUpModalOptions {
  planId?: string;
  category?: "STUDENT" | "ATO";
}

export function openSignUpModal(options?: SignUpModalOptions) {
  if (LOGIN_ONLY_PUBLIC_MODE) return;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("rotorcraft_open_signup_modal", { detail: options || {} }));
  }
}

interface PlanDefinition {
  id: string;
  category: "STUDENT" | "ATO";
  badge?: string;
  title: string;
  subtitle: string;
  priceFormatted: string;
  priceNote: string;
  durationDays?: number;
  seats?: number;
  features: string[];
}

const AVAILABLE_PLANS: PlanDefinition[] = [
  // Student Passes
  {
    id: "student-6m",
    category: "STUDENT",
    badge: "RECOMMENDED FOR PPL(H)",
    title: "6-Month Student Access Pass",
    subtitle: "Ideal for full-time PPL(H) flight training blocks.",
    priceFormatted: "R 1,450",
    priceNote: "Single one-time payment • 180 Days Full Access",
    durationDays: 180,
    features: [
      "All 8 SACAA PPL(H) ground school subjects",
      "Unlimited Practice Mode with option rationales",
      "Timed SACAA Exam Simulator (75% pass standard)",
      "Weak Area Auto-Drill targeting sub-topics < 75%",
      "Closed RAG Ground Tutor",
      "Detailed subject readiness score meters",
      "Instant student provisioning (No ATO/Admin accounts)",
    ],
  },
  {
    id: "student-12m",
    category: "STUDENT",
    badge: "1-YEAR PASS",
    title: "12-Month Extended Pass",
    subtitle: "Designed for part-time pilots balancing ground theory & flying.",
    priceFormatted: "R 2,250",
    priceNote: "Single one-time payment • 365 Days Full Access",
    durationDays: 365,
    features: [
      "Everything in the 6-Month Pass",
      "Extended 1-Year access guarantee (365 days)",
      "Free syllabus updates for regulatory CAR changes",
      "Priority RAG Ground Tutor search grounding queue",
      "Downloadable revision summary sheets",
      "Seamless transfer to ATO tracking account",
    ],
  },
  // Flight School / ATO Packages
  {
    id: "ato-cohort",
    category: "ATO",
    badge: "10 STUDENT SEATS",
    title: "Student Cohort Pass",
    subtitle: "10 Student Seats • 12 Months Pool Validity",
    priceFormatted: "R 14,500",
    priceNote: "12 Months Pool Validity • R 1,450 / seat",
    seats: 10,
    features: [
      "Full access to 8 SACAA PPL(H) subjects",
      "Dedicated ATO CFI Dashboard",
      "Automated Ground Readiness PDF Sign-Offs",
      "Direct RAG Ground Tutor for all students",
      "Cohort Average Pass Tracking",
      "Creates Super Admin + Associated ATO Portal",
    ],
  },
  {
    id: "ato-pro",
    category: "ATO",
    badge: "MOST POPULAR FOR FLIGHT SCHOOLS",
    title: "Flight School Pro",
    subtitle: "25 Student Seats • 12 Months Pool Validity",
    priceFormatted: "R 32,500",
    priceNote: "12 Months Pool Validity • 10% Volume Discount",
    seats: 25,
    features: [
      "Everything in Student Cohort",
      "Custom Flight School Branding on Certificates",
      "Instructor Performance Analytics by Subject",
      "Priority Customer & Syllabus Support",
      "Instant Seat Reallocation for Graduated Students",
      "Creates Super Admin + Associated ATO Portal",
    ],
  },
  {
    id: "ato-enterprise",
    category: "ATO",
    badge: "50+ SEATS",
    title: "Academy Enterprise",
    subtitle: "50+ Student Seats • Multi-Year / Ongoing",
    priceFormatted: "Custom ATO Quote",
    priceNote: "Scalable enterprise volume pricing",
    seats: 50,
    features: [
      "Unlimited Instructor & Examiner Accounts",
      "Dedicated Account & Syllabus Specialist",
      "Custom Internal Question Bank Ingestion",
      "API Integration with School Flight Operations",
      "Quarterly CAA Syllabus Review Briefings",
      "Creates Super Admin + Associated ATO Portal",
    ],
  },
];

interface SignUpModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  initialPlanId?: string;
  initialCategory?: "STUDENT" | "ATO";
}

export function SignUpModal({
  isOpen: propsIsOpen,
  onClose: propsOnClose,
  initialPlanId,
  initialCategory,
}: SignUpModalProps) {
  const router = useRouter();

  // Internal open state to support global event bus trigger
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = !LOGIN_ONLY_PUBLIC_MODE && ((propsIsOpen ?? false) || internalIsOpen);

  const handleClose = () => {
    setInternalIsOpen(false);
    if (propsOnClose) {
      propsOnClose();
    }
  };

  // Modal Step State: 'SELECT_PLAN' | 'DETAILS' | 'SUCCESS'
  const [step, setStep] = useState<"SELECT_PLAN" | "DETAILS" | "SUCCESS">("SELECT_PLAN");

  // Plan Selection State
  const [category, setCategory] = useState<"STUDENT" | "ATO">(initialCategory || "STUDENT");
  const [selectedPlanId, setSelectedPlanId] = useState<string>(initialPlanId || "student-6m");

  // Form Fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [flightSchool, setFlightSchool] = useState("");
  const [customAtoName, setCustomAtoName] = useState("");
  const [primaryHelicopter, setPrimaryHelicopter] = useState("Robinson R44 Raven II");
  const [splNumber, setSplNumber] = useState("");

  // Flight School Seat Request State (Only enabled when student selects a school registered on the platform)
  const [isRequestingSchoolSeat, setIsRequestingSchoolSeat] = useState(false);

  // Sync latest registered schools from server when modal opens
  const [registeredSchoolsList, setRegisteredSchoolsList] = useState(() => UserManager.getRegisteredSchools());

  useEffect(() => {
    if (!isOpen) return;
    setRegisteredSchoolsList(UserManager.getRegisteredSchools());
    Promise.all([
      UserManager.fetchUsersFromServer(),
      SchoolManager.fetchSchoolsFromServer(),
    ]).then(() => {
      setRegisteredSchoolsList(UserManager.getRegisteredSchools());
    });
  }, [isOpen]);

  // Compute registered school check (strictly false until the student chooses a school registered on the platform)
  const currentSchoolTarget =
    !flightSchool || flightSchool === "Independent / Self-Study"
      ? ""
      : flightSchool === "OTHER"
      ? customAtoName.trim()
      : flightSchool;
  const registrationCheck = currentSchoolTarget
    ? UserManager.isSchoolRegisteredByAdmin(currentSchoolTarget)
    : { isRegistered: false as const };
  const isSchoolRegistered = Boolean(currentSchoolTarget && registrationCheck.isRegistered);

  // ATO Specific Form Fields
  const [atoSchoolName, setAtoSchoolName] = useState("");
  const [atoAccreditationNumber, setAtoAccreditationNumber] = useState("");

  // UI state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasCopiedReceipt, setHasCopiedReceipt] = useState(false);

  // Success Confirmation State
  const [createdSummary, setCreatedSummary] = useState<{
    accountType: "STUDENT" | "FLIGHT_SCHOOL";
    primaryRole: string;
    fullName: string;
    email: string;
    passwordSent: string;
    organization: string;
    activePass: string;
    destinationUrl: string;
    associatedAtoEmail?: string;
  } | null>(null);

  // Listen to global open event
  useEffect(() => {
    const handleGlobalOpen = (e: any) => {
      const detail: SignUpModalOptions = e.detail || {};
      if (detail.category) {
        setCategory(detail.category);
      }
      if (detail.planId) {
        setSelectedPlanId(detail.planId);
        const matched = AVAILABLE_PLANS.find((p) => p.id === detail.planId);
        if (matched) {
          setCategory(matched.category);
        }
      }
      setErrorMessage(null);
      setFlightSchool("");
      setCustomAtoName("");
      setIsRequestingSchoolSeat(false);
      setStep("SELECT_PLAN");
      setInternalIsOpen(true);
    };

    window.addEventListener("rotorcraft_open_signup_modal", handleGlobalOpen);
    return () => window.removeEventListener("rotorcraft_open_signup_modal", handleGlobalOpen);
  }, []);

  // Update category when initial props change
  useEffect(() => {
    if (initialCategory) setCategory(initialCategory);
    if (initialPlanId) {
      setSelectedPlanId(initialPlanId);
      const matched = AVAILABLE_PLANS.find((p) => p.id === initialPlanId);
      if (matched) setCategory(matched.category);
    }
  }, [initialCategory, initialPlanId]);

  const selectedPlan = AVAILABLE_PLANS.find((p) => p.id === selectedPlanId) || AVAILABLE_PLANS[0];

  const handleGeneratePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
    let gen = "";
    for (let i = 0; i < 12; i++) {
      gen += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(gen);
  };

  const handleProceedToDetails = () => {
    setErrorMessage(null);
    setStep("DETAILS");
  };

  const handleBackToPlans = () => {
    setErrorMessage(null);
    setStep("SELECT_PLAN");
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (!fullName.trim()) {
      setErrorMessage("Please enter your full legal name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setErrorMessage("Please enter a valid aviation email address.");
      return;
    }
    if (!password.trim() || password.trim().length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    if (selectedPlan.category === "STUDENT") {
      if (!flightSchool) {
        setErrorMessage("Please select which flight school you are a part of (or choose Independent / Self-Study).");
        return;
      }
      if (flightSchool === "OTHER" && !customAtoName.trim()) {
        setErrorMessage("Please enter the name of your flight school.");
        return;
      }
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check if email already taken
    if (UserManager.isEmailTaken(cleanEmail)) {
      setErrorMessage("An account with this email address already exists. Please choose a different email or sign in.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (selectedPlan.category === "STUDENT") {
        // ==========================================
        // 1. STUDENT PLAN LOGIC:
        // ONLY create a Student account!
        // Strictly NO Admin and NO ATO accounts associated!
        // ==========================================
        const school = (isSchoolRegistered && registrationCheck.registeredSchool)
          ? registrationCheck.registeredSchool
          : flightSchool === "OTHER" 
            ? (customAtoName.trim() || "Independent Flight Training")
            : flightSchool;

        if (isRequestingSchoolSeat && isSchoolRegistered) {
          // CADET SEAT REQUEST: Request to be added to school's active seat pool (free for student)
          const studentProfile = UserManager.createUser({
            name: fullName.trim(),
            email: cleanEmail,
            password: password.trim(),
            initialPassword: password.trim(),
            role: "STUDENT",
            canAddUsers: false,
            isIndependentStudent: false,
            seat_request_status: "PENDING",
            seat_requested_at: new Date().toISOString(),
            seat_requested_school: school,
            ato_access_status: "NONE",
            status: "PAUSED",
            statusReason: `Awaiting seat allocation from ${school}.`,
            active_pass_type: "SEAT_REQUEST",
            access_expires_at: new Date().toISOString(),
            access_until_revoked: false,
            flightSchool: school,
            ato_name: school,
            primaryHelicopter: primaryHelicopter || "Robinson R44 Raven II",
            splNumber: splNumber.trim() || `SACAA-SPL-${Math.floor(100000 + Math.random() * 900000)}`,
            phone: phone.trim() || "+27 82 000 0000",
            student_flight_hours: 0,
            readiness_status: "NOT_STARTED",
            isDemo: false,
          });

          // Dispatch notification to flight school admin / ATO manager
          AdminNotificationManager.addNotification({
            type: "SEAT_REQUEST",
            title: `Student Seat Request: ${studentProfile.name}`,
            message: `Student ${studentProfile.name} (${studentProfile.email}) registered and requested to be added to ${school}'s active seat pool.`,
            timestamp: new Date().toISOString(),
            userId: studentProfile.id,
            userName: studentProfile.name,
            userEmail: studentProfile.email,
            flightSchool: school,
            status: "PENDING",
          });

          ProfileManager.setActiveProfile(studentProfile);
          NewUserTourManager.prepareLoginSession(studentProfile);

          setCreatedSummary({
            accountType: "STUDENT",
            primaryRole: "Student (Seat Allocation Requested)",
            fullName: studentProfile.name,
            email: studentProfile.email,
            passwordSent: password.trim(),
            organization: school,
            activePass: `Sponsored Seat Request • Awaiting Approval from ${school}`,
            destinationUrl: "/student/dashboard",
          });

          setIsSubmitting(false);
          setStep("SUCCESS");

        } else {
          // INDEPENDENT / SELF-FUNDED CADET PASS
          const duration = selectedPlan.durationDays || 180;
          const expiresAt = new Date(Date.now() + duration * 86400000).toISOString();

          const studentProfile = UserManager.createUser({
            name: fullName.trim(),
            email: cleanEmail,
            password: password.trim(),
            initialPassword: password.trim(),
            role: "STUDENT",
            canAddUsers: false,
            isIndependentStudent: true,
            seat_request_status: "NONE",
            ato_access_status: "NONE",
            status: "ACTIVE",
            active_pass_type: selectedPlan.id === "student-12m" ? "12_MONTH" : "6_MONTH",
            access_expires_at: expiresAt,
            access_until_revoked: false,
            flightSchool: school,
            ato_name: school,
            primaryHelicopter: primaryHelicopter || "Robinson R44 Raven II",
            splNumber: splNumber.trim() || `SACAA-SPL-${Math.floor(100000 + Math.random() * 900000)}`,
            phone: phone.trim() || "+27 82 000 0000",
            student_flight_hours: 0,
            readiness_status: "NOT_STARTED",
            isDemo: false,
          });

          // Set active student session
          ProfileManager.setActiveProfile(studentProfile);
          NewUserTourManager.prepareLoginSession(studentProfile);

          setCreatedSummary({
            accountType: "STUDENT",
            primaryRole: "Student (PPL-H Candidate)",
            fullName: studentProfile.name,
            email: studentProfile.email,
            passwordSent: password.trim(),
            organization: school,
            activePass: selectedPlan.title,
            destinationUrl: "/student/dashboard",
          });

          setIsSubmitting(false);
          setStep("SUCCESS");
        }

      } else {
        // ==========================================
        // 2. FLIGHT SCHOOL / ATO PACKAGE LOGIC:
        // Provision exact package tier:
        // - Student Cohort Pass (ATO_COHORT): 10 Student Seats, 5 Instructor Seats
        // - Flight School Pro (ATO_PRO): 25 Student Seats, 15 Instructor Seats
        // - Academy Enterprise (ATO_ENTERPRISE): 50+ Student Seats, Unlimited Instructor Seats
        // ==========================================
        const schoolName = atoSchoolName.trim() || `${fullName.trim()}'s Flight Academy`;
        const expiresAt = "2099-12-31T23:59:59Z";
        const poolValidUntil = new Date(Date.now() + 365 * 86400000).toISOString();
        const schoolPackageTier: "ATO_COHORT" | "ATO_PRO" | "ATO_ENTERPRISE" =
          selectedPlan.id === "ato-enterprise"
            ? "ATO_ENTERPRISE"
            : selectedPlan.id === "ato-pro"
            ? "ATO_PRO"
            : "ATO_COHORT";
        const studentSeats =
          schoolPackageTier === "ATO_ENTERPRISE"
            ? 50
            : schoolPackageTier === "ATO_PRO"
            ? 25
            : 10;
        const atoSeats =
          schoolPackageTier === "ATO_ENTERPRISE"
            ? 9999
            : schoolPackageTier === "ATO_PRO"
            ? 15
            : 5;

        // Create the ATO Manager account (Primary Flight School Account)
        const atoProfile = UserManager.createUser({
          name: fullName.trim(),
          email: cleanEmail,
          password: password.trim(),
          initialPassword: password.trim(),
          role: "ATO_MANAGER",
          canAddUsers: true,
          isSuperAto: true,
          status: "ACTIVE",
          active_pass_type: schoolPackageTier,
          packageTier: schoolPackageTier,
          student_seat_limit: studentSeats,
          ato_seat_limit: atoSeats,
          access_expires_at: expiresAt,
          access_until_revoked: true,
          flightSchool: schoolName,
          ato_name: schoolName,
          ato_id: atoAccreditationNumber.trim() || undefined,
          phone: phone.trim() || "+27 11 000 0000",
          isDemo: false,
        });

        // Register the school with its exact active package tier
        SchoolManager.createSchool(
          {
            name: schoolName,
            atoNumber: atoAccreditationNumber.trim() || undefined,
            contactEmail: cleanEmail,
            contactPhone: phone.trim() || undefined,
            status: "ACTIVE",
            packageTier: schoolPackageTier,
            poolValidUntil,
            studentSeatLimit: studentSeats,
            atoSeatLimit: atoSeats,
          },
          { id: atoProfile.id, name: atoProfile.name }
        ).catch(() => {});

        // Set active ATO persona pointer to this account
        UserManager.setActiveAtoUser(atoProfile.id);

        // Sign in as ATO Manager (Primary Flight School Account)
        ProfileManager.setActiveProfile(atoProfile);
        NewUserTourManager.prepareLoginSession(atoProfile);

        const instructorLabel =
          schoolPackageTier === "ATO_ENTERPRISE"
            ? "Unlimited Instructor Seats"
            : `${atoSeats} Instructor Seats`;

        setCreatedSummary({
          accountType: "FLIGHT_SCHOOL",
          primaryRole: "ATO Manager (Primary Flight School Account)",
          fullName: atoProfile.name,
          email: atoProfile.email,
          passwordSent: password.trim(),
          organization: schoolName,
          activePass: `${selectedPlan.title} • ${studentSeats} Student Seats & ${instructorLabel}`,
          destinationUrl: "/ato/dashboard",
        });

        setIsSubmitting(false);
        setStep("SUCCESS");
      }
    } catch (err: any) {
      console.error("Sign-up error:", err);
      setErrorMessage(err?.message || "Failed to create account. Please check details and try again.");
      setIsSubmitting(false);
    }
  };

  const handleCopyReceipt = () => {
    if (!createdSummary) return;
    const txt = 
      `ROTORCRAFT ACADEMY - NEW ACCOUNT REGISTRATION RECEIPT\n` +
      `=====================================================\n` +
      `Account Type: ${createdSummary.primaryRole}\n` +
      `Full Name: ${createdSummary.fullName}\n` +
      `Login Email: ${createdSummary.email}\n` +
      `Password: ${createdSummary.passwordSent}\n` +
      `Organization: ${createdSummary.organization}\n` +
      `Plan: ${createdSummary.activePass}\n` +
      (createdSummary.associatedAtoEmail ? `Associated ATO CFI Account: ${createdSummary.associatedAtoEmail}\n` : '') +
      `Portal Launch: https://rotorcraftacademy.co.za${createdSummary.destinationUrl}\n`;
    navigator.clipboard.writeText(txt);
    setHasCopiedReceipt(true);
    setTimeout(() => setHasCopiedReceipt(false), 3000);
  };

  const handleLaunchPortal = () => {
    if (!createdSummary) return;
    handleClose();
    router.push(createdSummary.destinationUrl);
  };

  const handleSkipAddUsersToDashboard = () => {
    if (!createdSummary) return;
    NewUserTourManager.dismissAtoAddUsersPrompt(UserManager.getActiveAtoUser());
    handleClose();
    router.push(createdSummary.destinationUrl);
  };

  if (!isOpen) return null;

  return (
    <ModalPortal isOpen={isOpen} onClose={handleClose} maxWidth="max-w-4xl">
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="md" surface="light" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-indigo-950 dark:text-white tracking-tight">
                  Rotorcraft Academy Sign-Up
                </h2>
                <span className="rounded bg-cyan-100 dark:bg-cyan-950/80 px-2 py-0.5 text-[10px] font-bold text-cyan-800 dark:text-cyan-300">
                  SACAA PPL(H)
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {step === "SELECT_PLAN" && "Step 1 of 2: Select your training or flight school license plan"}
                {step === "DETAILS" && `Step 2 of 2: Complete ${selectedPlan.category === "STUDENT" ? "Student Pilot" : "Flight School Super Admin"} registration`}
                {step === "SUCCESS" && "Account ready • Direct portal access provisioned"}
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Scroll Area */}
        <div className="overflow-y-auto p-6 flex-1">

          {/* STEP 1: PLAN SELECTION */}
          {step === "SELECT_PLAN" && (
            <div className="space-y-6">
              
              {/* Category Selector Tabs */}
              <div className="flex justify-center">
                <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => {
                      setCategory("STUDENT");
                      if (!selectedPlanId.startsWith("student")) {
                        setSelectedPlanId("student-6m");
                      }
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      category === "STUDENT"
                        ? "bg-white dark:bg-indigo-900 text-indigo-950 dark:text-cyan-300 shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 text-cyan-500" />
                    <span>Student Passes (Independent Students)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCategory("ATO");
                      if (!selectedPlanId.startsWith("ato")) {
                        setSelectedPlanId("ato-cohort");
                      }
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      category === "ATO"
                        ? "bg-white dark:bg-indigo-900 text-indigo-950 dark:text-cyan-300 shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-cyan-500" />
                    <span>Flight School / ATO Packages</span>
                  </button>
                </div>
              </div>

              {/* Informative description banner */}
              <div className={`p-3.5 rounded-xl text-xs flex items-start gap-3 border ${
                category === "STUDENT"
                  ? "bg-cyan-50/70 border-cyan-200 text-cyan-950 dark:bg-cyan-950/30 dark:border-cyan-800 dark:text-cyan-200"
                  : "bg-indigo-50/70 border-indigo-200 text-indigo-950 dark:bg-indigo-950/30 dark:border-indigo-800 dark:text-indigo-200"
              }`}>
                {category === "STUDENT" ? (
                  <>
                    <GraduationCap className="w-5 h-5 text-cyan-600 flex-shrink-0 mt-0.5" />
                    <div className="leading-relaxed">
                      <strong className="font-bold text-cyan-900 dark:text-cyan-100">Independent Student Pilot Account:</strong> Selecting a Student Pass creates an account exclusively for student study, exam simulations, and RAG Ground Tutor access. <strong>No flight school or admin portals are created or associated.</strong>
                    </div>
                  </>
                ) : (
                  <>
                    <Building2 className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                    <div className="leading-relaxed">
                      <strong className="font-bold text-indigo-900 dark:text-indigo-100">Flight School Multi-Seat Package:</strong> Selecting a Flight School package creates your <strong>Super Admin account</strong> (the account you sign up and log in with) as well as an <strong>Associated ATO Management Console</strong> for your flight instructors. Super Admin access can be edited or changed later.
                    </div>
                  </>
                )}
              </div>

              {/* Plan Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {AVAILABLE_PLANS.filter((p) => p.category === category).map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  return (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`relative flex flex-col justify-between p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                        isSelected
                          ? "border-cyan-500 bg-cyan-50/30 dark:bg-cyan-950/20 shadow-md ring-2 ring-cyan-500/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                      }`}
                    >
                      {/* Badge */}
                      {plan.badge && (
                        <div className="mb-2">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                            plan.badge.includes("RECOMMENDED") || plan.badge.includes("MOST POPULAR")
                              ? "bg-cyan-500 text-indigo-950 shadow-xs"
                              : "bg-indigo-100 dark:bg-indigo-950 text-indigo-900 dark:text-indigo-300"
                          }`}>
                            {plan.badge}
                          </span>
                        </div>
                      )}

                      {/* Title & Price */}
                      <div>
                        <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                          {plan.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 min-h-[32px]">
                          {plan.subtitle}
                        </p>

                        <div className="mt-3 mb-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                          <div className="text-2xl font-black text-indigo-950 dark:text-white">
                            {plan.priceFormatted}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            {plan.priceNote}
                          </div>
                        </div>

                        {/* Features List */}
                        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                          {plan.features.slice(0, 5).map((feat, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500 flex-shrink-0 mt-0.5" />
                              <span className="leading-tight">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Selection Checkbox / Radio */}
                      <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">
                          {isSelected ? "Selected Plan" : "Click to select"}
                        </span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                          isSelected
                            ? "bg-cyan-500 border-cyan-500 text-white"
                            : "border-slate-300 dark:border-slate-600"
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Step 1 Footer */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="text-xs text-slate-500">
                  Selected: <strong className="text-indigo-950 dark:text-white font-bold">{selectedPlan.title}</strong> ({selectedPlan.priceFormatted})
                </div>

                <button
                  type="button"
                  onClick={handleProceedToDetails}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  <span>Continue to Registration</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: REGISTRATION FORM */}
          {step === "DETAILS" && (
            <form onSubmit={handleSubmitRegistration} className="space-y-5">
              
              {/* Plan Banner with Back Button */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-600">
                    Selected Training Tier
                  </span>
                  <div className="font-extrabold text-sm text-indigo-950 dark:text-white">
                    {selectedPlan.title} • {selectedPlan.priceFormatted}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {selectedPlan.priceNote}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleBackToPlans}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  Change Plan
                </button>
              </div>

              {/* Exact Role Specification Notice */}
              {selectedPlan.category === "STUDENT" ? (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong>Student Registration:</strong> You are creating an independent student pilot account with full exam simulation and RAG Ground Tutor capabilities. <strong>Strictly no administrative or ATO accounts will be associated.</strong>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 dark:bg-indigo-950/30 dark:border-indigo-800 dark:text-indigo-200 text-xs flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong>Flight School Super Admin Registration:</strong> You are creating the <strong>Super Admin account</strong> (the account you sign up with and manage platform credentials from) and an <strong>Associated ATO CFI Portal</strong> for instructor sign-offs. Super Admin privileges can be added to or changed later in User Management.
                  </div>
                </div>
              )}

              {/* Error Message */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="leading-relaxed">{errorMessage}</div>
                </div>
              )}

              {/* Form Input Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {selectedPlan.category === "STUDENT" ? "Student Full Legal Name *" : "Super Admin Full Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={selectedPlan.category === "STUDENT" ? "e.g. Sarah Jenkins" : "e.g. Capt. Johan Brand"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {selectedPlan.category === "STUDENT" ? "Aviation Email Address *" : "Primary Super Admin Email *"}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. pilot@aviation.co.za"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {/* Password with Generator */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Account Password *
                    </label>
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      className="text-[11px] text-cyan-600 hover:text-cyan-700 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Generate Strong</span>
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter minimum 6 characters"
                      className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Phone Number */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Contact Mobile Number {selectedPlan.category === "ATO" && "*"}
                  </label>
                  <input
                    type="tel"
                    required={selectedPlan.category === "ATO"}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+27 82 000 0000"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {/* Conditional Fields: STUDENT Specific */}
                {selectedPlan.category === "STUDENT" && (
                  <>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Which Flight School (ATO) are you a part of? *
                      </label>
                      <select
                        required
                        value={flightSchool}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFlightSchool(val);
                          if (!val || val === "Independent / Self-Study") {
                            setIsRequestingSchoolSeat(false);
                            return;
                          }
                          const target = val === "OTHER" ? customAtoName.trim() : val;
                          const check = target
                            ? UserManager.isSchoolRegisteredByAdmin(target)
                            : { isRegistered: false };
                          setIsRequestingSchoolSeat(check.isRegistered);
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 font-medium"
                      >
                        <option value="">-- Select your Flight School (or Independent / Other) --</option>
                        {registeredSchoolsList.map((rs) => (
                          <option key={rs.name} value={rs.name}>
                            {rs.name}
                          </option>
                        ))}
                        {!registeredSchoolsList.some((s) => s.name.toLowerCase().includes("henley air")) && (
                          <option value="Henley Air Flight Training">Henley Air Flight Training</option>
                        )}
                        <option value="Independent / Self-Study">Independent / Self-Study (Not Enrolled at a Flight School)</option>
                        <option value="OTHER">Other Flight Academy (Enter Custom Name Below)</option>
                      </select>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Select the flight school you train with. If your school is registered on Rotorcraft Academy, sponsored seat options will appear automatically.
                      </p>
                    </div>

                    {flightSchool === "OTHER" && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Flight School Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={customAtoName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCustomAtoName(val);
                            const check = val.trim()
                              ? UserManager.isSchoolRegisteredByAdmin(val.trim())
                              : { isRegistered: false };
                            setIsRequestingSchoolSeat(check.isRegistered);
                          }}
                          placeholder="e.g. Durban Heli Academy"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    )}

                    {/* REGISTERED PARTNER SCHOOL SEAT REQUEST BANNER — ONLY SHOWN IF SELECTED SCHOOL IS REGISTERED ON THE PLATFORM */}
                    {isSchoolRegistered && registrationCheck.registeredSchool && (
                      <div className="sm:col-span-2 p-4 rounded-xl border-2 border-cyan-400 dark:border-cyan-600 bg-cyan-50/80 dark:bg-cyan-950/40 space-y-3 animate-fadeIn">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-xl bg-cyan-500 text-indigo-950 font-bold flex-shrink-0">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-xs text-indigo-950 dark:text-cyan-200">
                                {registrationCheck.registeredSchool} is an Accredited Platform Partner
                              </span>
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/80 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700">
                                SPONSORED SEATS AVAILABLE
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                              Your flight school maintains an institutional ground school portal on Rotorcraft Academy. As an enrolled student, you can request your school to allocate an active ground theory seat to you from their seat pool, or you may purchase a self-funded pass.
                            </p>

                            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                onClick={() => setIsRequestingSchoolSeat(true)}
                                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                  isRequestingSchoolSeat
                                    ? "bg-cyan-500 text-indigo-950 border-cyan-600 shadow-sm font-bold ring-2 ring-cyan-400"
                                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-400"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold">Request Flight School Seat</span>
                                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                                    FREE FOR STUDENT
                                  </span>
                                </div>
                                <p className={`text-[11px] mt-1 ${isRequestingSchoolSeat ? "text-indigo-900" : "text-slate-500 dark:text-slate-400"}`}>
                                  School CFI accepts/rejects. Zero payment required today.
                                </p>
                              </button>

                              <button
                                type="button"
                                onClick={() => setIsRequestingSchoolSeat(false)}
                                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                  !isRequestingSchoolSeat
                                    ? "bg-indigo-900 text-cyan-300 border-indigo-700 shadow-sm font-bold ring-2 ring-indigo-500"
                                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold">Self-Funded Pass</span>
                                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                    {selectedPlan.priceFormatted}
                                  </span>
                                </div>
                                <p className={`text-[11px] mt-1 ${!isRequestingSchoolSeat ? "text-cyan-200" : "text-slate-500 dark:text-slate-400"}`}>
                                  Private study pass. Instant checkout access.
                                </p>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Primary Training Helicopter
                      </label>
                      <select
                        value={primaryHelicopter}
                        onChange={(e) => setPrimaryHelicopter(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                      >
                        <option value="Robinson R44 Raven II">Robinson R44 Raven II (Hydraulics / Lycoming IO-540)</option>
                        <option value="Bell 206B JetRanger">Bell 206B JetRanger (Allison 250-C20B Turbine)</option>
                        <option value="Guimbal Cabri G2">Guimbal Cabri G2 (Fenestron / Lycoming O-360)</option>
                        <option value="Robinson R22 Beta II">Robinson R22 Beta II (Lycoming O-360-J2A)</option>
                        <option value="Airbus H125 / AS350">Airbus H125 / AS350 Ecureuil</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        SACAA SPL License # (Optional)
                      </label>
                      <input
                        type="text"
                        value={splNumber}
                        onChange={(e) => setSplNumber(e.target.value)}
                        placeholder="SACAA-SPL-XXXXXX"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </>
                )}

                {/* Conditional Fields: ATO Specific */}
                {selectedPlan.category === "ATO" && (
                  <>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Flight School / ATO Academy Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={atoSchoolName}
                        onChange={(e) => setAtoSchoolName(e.target.value)}
                        placeholder="e.g. Highveld Rotorcraft Training Academy"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        SACAA ATO Accreditation Number
                      </label>
                      <input
                        type="text"
                        value={atoAccreditationNumber}
                        onChange={(e) => setAtoAccreditationNumber(e.target.value)}
                        placeholder="e.g. ATO 0215"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Allocated Student Seats
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={`${selectedPlan.seats || 10} Enrolled Student Seats`}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-400 font-bold"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Form Action Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleBackToPlans}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  ← Back to Plans
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{isRequestingSchoolSeat && isSchoolRegistered ? "Dispatching Seat Request..." : "Provisioning Credentials..."}</span>
                    </>
                  ) : isRequestingSchoolSeat && isSchoolRegistered ? (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Send Seat Request to {registrationCheck.registeredSchool || "Flight School"}</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Sign-Up &amp; Launch Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: REGISTRATION SUCCESS */}
          {step === "SUCCESS" && createdSummary && (
            <div className="text-center py-4 space-y-6">
              
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl font-black text-indigo-950 dark:text-white tracking-tight">
                  {createdSummary.activePass.includes("Sponsored Seat Request")
                    ? "Student Seat Request Dispatched!"
                    : createdSummary.accountType === "STUDENT" 
                    ? "Student Account Provisioned!" 
                    : "Flight School Super Admin & ATO Created!"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                  {createdSummary.activePass.includes("Sponsored Seat Request")
                    ? `Your seat enrollment request was delivered to ${createdSummary.organization}. Once allocated by your Chief Flight Instructor, your 180-Day SACAA Ground Theory pass will activate automatically.`
                    : createdSummary.accountType === "STUDENT"
                    ? "Your SACAA PPL(H) theoretical exam engine is live. No administrative or ATO accounts were created."
                    : "You are signed in as Super Admin. An associated ATO Flight School Console has been provisioned. Super Admin details can be changed later."}
                </p>
              </div>

              {/* Credentials Card */}
              <div className="max-w-md mx-auto text-left p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Account Type:</span>
                  <span className="font-bold text-indigo-900 dark:text-cyan-300">{createdSummary.primaryRole}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Full Name:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{createdSummary.fullName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Login Email:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{createdSummary.email}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Password:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{createdSummary.passwordSent}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Organization:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{createdSummary.organization}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Active Pass:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{createdSummary.activePass}</span>
                </div>

                {createdSummary.associatedAtoEmail && (
                  <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] text-indigo-900 dark:text-indigo-300">
                    <span className="font-bold">Associated ATO Console:</span> {createdSummary.associatedAtoEmail}
                  </div>
                )}
              </div>

              {createdSummary.accountType === "FLIGHT_SCHOOL" && (
                <div className="max-w-md mx-auto p-4 rounded-xl bg-cyan-50/80 dark:bg-cyan-950/30 border border-cyan-300 dark:border-cyan-800 text-left flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-indigo-900 text-cyan-400 flex-shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="text-xs">
                    <div className="font-extrabold text-indigo-950 dark:text-cyan-200">
                      Would you like to add your students &amp; instructors now?
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      Your seat pool is ready. Add student pilots or ATO staff right away so they can sign in and begin SACAA PPL(H) study immediately.
                    </p>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCopyReceipt}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  {hasCopiedReceipt ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Copied Credentials!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Account Credentials</span>
                    </>
                  )}
                </button>

                {createdSummary.accountType === "FLIGHT_SCHOOL" ? (
                  <>
                    <button
                      type="button"
                      onClick={handleSkipAddUsersToDashboard}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <span>Skip to Dashboard</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLaunchPortal}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-md transition-all cursor-pointer"
                    >
                      <Users className="w-4 h-4" />
                      <span>Add Students &amp; Staff Now</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleLaunchPortal}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-md transition-all cursor-pointer"
                  >
                    <span>Launch Student Exam Engine</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

            </div>
          )}

        </div>

      </div>
    </ModalPortal>
  );
}
