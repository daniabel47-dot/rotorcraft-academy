import {
  AccountSpecialistInfo,
  PackageTier,
  RegisteredSchool,
  SchoolPackageTier,
  SupportPriorityTier,
  UserProfile,
} from "@/types";

export interface PackageFeatureSet {
  // Core / Student Cohort Pass
  fullSacaa8Subjects: boolean;
  atoCfiDashboard: boolean;
  automatedReadinessPdf: boolean;
  directRagTutor: boolean;
  cohortAveragePassTracking: boolean;

  // Flight School Pro
  customCertificateBranding: boolean;
  instructorSubjectAnalytics: boolean;
  priorityCustomerSyllabusSupport: boolean;
  instantSeatReallocation: boolean;

  // Academy Enterprise
  unlimitedInstructorAccounts: boolean;
  dedicatedAccountSpecialist: boolean;
  customQuestionBankIngestion: boolean;
  fmsApiIntegration: boolean;
  quarterlyCaaBriefings: boolean;

  // Student-specific
  priorityRagQueue: boolean;
  downloadableRevisionSheets: boolean;
}

export interface PackageDefinition {
  tier: PackageTier;
  name: string;
  shortLabel: string;
  badgeText: string;
  priceLabel: string;
  validityLabel: string;
  defaultStudentSeats: number;
  defaultInstructorSeats: number; // -1 means unlimited
  supportPriority: SupportPriorityTier;
  features: PackageFeatureSet;
}

export const DEFAULT_ENTERPRISE_SPECIALIST: AccountSpecialistInfo = {
  name: "Capt. Dani Abel",
  title: "Dedicated ATO Account & SACAA Syllabus Specialist",
  email: "daniabel47@gmail.com",
  phone: "+27 82 555 0140",
  availability: "Mon–Fri 07:30–17:00 SAST • Priority Direct Line",
  notes:
    "Direct escalation channel for Enterprise ATO syllabus alignment, FMS API onboarding, and custom internal question bank reviews.",
};

export const PACKAGE_DEFINITIONS: Record<PackageTier, PackageDefinition> = {
  STUDENT_6M: {
    tier: "STUDENT_6M",
    name: "6-Month Student Access Pass",
    shortLabel: "6-Month Pass",
    badgeText: "Student 6M",
    priceLabel: "R 1,450",
    validityLabel: "180 Days Full Access",
    defaultStudentSeats: 1,
    defaultInstructorSeats: 0,
    supportPriority: "STANDARD",
    features: {
      fullSacaa8Subjects: true,
      atoCfiDashboard: false,
      automatedReadinessPdf: false,
      directRagTutor: true,
      cohortAveragePassTracking: false,
      customCertificateBranding: false,
      instructorSubjectAnalytics: false,
      priorityCustomerSyllabusSupport: false,
      instantSeatReallocation: false,
      unlimitedInstructorAccounts: false,
      dedicatedAccountSpecialist: false,
      customQuestionBankIngestion: false,
      fmsApiIntegration: false,
      quarterlyCaaBriefings: false,
      priorityRagQueue: false,
      downloadableRevisionSheets: false,
    },
  },
  STUDENT_12M: {
    tier: "STUDENT_12M",
    name: "12-Month Extended Pass",
    shortLabel: "12-Month Pass",
    badgeText: "Student 12M",
    priceLabel: "R 2,250",
    validityLabel: "365 Days Full Access",
    defaultStudentSeats: 1,
    defaultInstructorSeats: 0,
    supportPriority: "STANDARD",
    features: {
      fullSacaa8Subjects: true,
      atoCfiDashboard: false,
      automatedReadinessPdf: false,
      directRagTutor: true,
      cohortAveragePassTracking: false,
      customCertificateBranding: false,
      instructorSubjectAnalytics: false,
      priorityCustomerSyllabusSupport: false,
      instantSeatReallocation: false,
      unlimitedInstructorAccounts: false,
      dedicatedAccountSpecialist: false,
      customQuestionBankIngestion: false,
      fmsApiIntegration: false,
      quarterlyCaaBriefings: false,
      priorityRagQueue: true,
      downloadableRevisionSheets: true,
    },
  },
  ATO_COHORT: {
    tier: "ATO_COHORT",
    name: "Student Cohort Pass",
    shortLabel: "Cohort Pass",
    badgeText: "Cohort Pass",
    priceLabel: "R 14,500",
    validityLabel: "12 Months Pool Validity",
    defaultStudentSeats: 10,
    defaultInstructorSeats: 5,
    supportPriority: "STANDARD",
    features: {
      fullSacaa8Subjects: true,
      atoCfiDashboard: true,
      automatedReadinessPdf: true,
      directRagTutor: true,
      cohortAveragePassTracking: true,
      customCertificateBranding: false,
      instructorSubjectAnalytics: false,
      priorityCustomerSyllabusSupport: false,
      instantSeatReallocation: false,
      unlimitedInstructorAccounts: false,
      dedicatedAccountSpecialist: false,
      customQuestionBankIngestion: false,
      fmsApiIntegration: false,
      quarterlyCaaBriefings: false,
      priorityRagQueue: false,
      downloadableRevisionSheets: true,
    },
  },
  ATO_PRO: {
    tier: "ATO_PRO",
    name: "Flight School Pro",
    shortLabel: "Flight School Pro",
    badgeText: "Flight School Pro",
    priceLabel: "R 32,500",
    validityLabel: "12 Months Pool Validity",
    defaultStudentSeats: 25,
    defaultInstructorSeats: 15,
    supportPriority: "PRIORITY",
    features: {
      fullSacaa8Subjects: true,
      atoCfiDashboard: true,
      automatedReadinessPdf: true,
      directRagTutor: true,
      cohortAveragePassTracking: true,
      customCertificateBranding: true,
      instructorSubjectAnalytics: true,
      priorityCustomerSyllabusSupport: true,
      instantSeatReallocation: true,
      unlimitedInstructorAccounts: false,
      dedicatedAccountSpecialist: false,
      customQuestionBankIngestion: false,
      fmsApiIntegration: false,
      quarterlyCaaBriefings: false,
      priorityRagQueue: true,
      downloadableRevisionSheets: true,
    },
  },
  ATO_ENTERPRISE: {
    tier: "ATO_ENTERPRISE",
    name: "Academy Enterprise",
    shortLabel: "Academy Enterprise",
    badgeText: "Enterprise",
    priceLabel: "Custom ATO Quote",
    validityLabel: "Multi-Year / Ongoing",
    defaultStudentSeats: 50,
    defaultInstructorSeats: -1, // Unlimited
    supportPriority: "DEDICATED",
    features: {
      fullSacaa8Subjects: true,
      atoCfiDashboard: true,
      automatedReadinessPdf: true,
      directRagTutor: true,
      cohortAveragePassTracking: true,
      customCertificateBranding: true,
      instructorSubjectAnalytics: true,
      priorityCustomerSyllabusSupport: true,
      instantSeatReallocation: true,
      unlimitedInstructorAccounts: true,
      dedicatedAccountSpecialist: true,
      customQuestionBankIngestion: true,
      fmsApiIntegration: true,
      quarterlyCaaBriefings: true,
      priorityRagQueue: true,
      downloadableRevisionSheets: true,
    },
  },
  ADMIN: {
    tier: "ADMIN",
    name: "Rotorcraft Super Admin",
    shortLabel: "Super Admin",
    badgeText: "Super Admin",
    priceLabel: "Internal",
    validityLabel: "Perpetual",
    defaultStudentSeats: 9999,
    defaultInstructorSeats: -1,
    supportPriority: "DEDICATED",
    features: {
      fullSacaa8Subjects: true,
      atoCfiDashboard: true,
      automatedReadinessPdf: true,
      directRagTutor: true,
      cohortAveragePassTracking: true,
      customCertificateBranding: true,
      instructorSubjectAnalytics: true,
      priorityCustomerSyllabusSupport: true,
      instantSeatReallocation: true,
      unlimitedInstructorAccounts: true,
      dedicatedAccountSpecialist: true,
      customQuestionBankIngestion: true,
      fmsApiIntegration: true,
      quarterlyCaaBriefings: true,
      priorityRagQueue: true,
      downloadableRevisionSheets: true,
    },
  },
};

export const SCHOOL_PACKAGE_TIERS: SchoolPackageTier[] = [
  "ATO_COHORT",
  "ATO_PRO",
  "ATO_ENTERPRISE",
];

export function isSchoolPackageTier(value: unknown): value is SchoolPackageTier {
  return value === "ATO_COHORT" || value === "ATO_PRO" || value === "ATO_ENTERPRISE";
}

export function normalizeSchoolPackageTier(
  rawTier?: string | null,
  studentSeatLimit?: number
): SchoolPackageTier {
  const clean = String(rawTier || "").trim().toUpperCase();
  if (clean === "ATO_ENTERPRISE" || clean === "ENTERPRISE" || clean === "ATO-ENTERPRISE") {
    return "ATO_ENTERPRISE";
  }
  if (clean === "ATO_PRO" || clean === "PRO" || clean === "ATO-PRO" || clean === "FLIGHT_SCHOOL_PRO") {
    return "ATO_PRO";
  }
  if (clean === "ATO_COHORT" || clean === "COHORT" || clean === "ATO-COHORT") {
    return "ATO_COHORT";
  }
  // Legacy fallback for schools created before explicit packageTier existed
  if (typeof studentSeatLimit === "number" && Number.isFinite(studentSeatLimit)) {
    if (studentSeatLimit >= 50) return "ATO_ENTERPRISE";
    if (studentSeatLimit >= 25) return "ATO_PRO";
  }
  return "ATO_COHORT";
}

export function planIdToPackageTier(planId?: string): PackageTier {
  const clean = String(planId || "").trim().toLowerCase();
  if (clean === "ato-enterprise" || clean === "ato_enterprise") return "ATO_ENTERPRISE";
  if (clean === "ato-pro" || clean === "ato_pro") return "ATO_PRO";
  if (clean === "ato-cohort" || clean === "ato_cohort") return "ATO_COHORT";
  if (clean === "student-12m" || clean === "pass_12m" || clean === "12_month") return "STUDENT_12M";
  return "STUDENT_6M";
}

export function resolveSchoolPackageTier(
  school?: Partial<RegisteredSchool> | null,
  fallbackUser?: Partial<UserProfile> | null
): SchoolPackageTier {
  if (school?.packageTier && isSchoolPackageTier(school.packageTier)) {
    return school.packageTier;
  }
  if (fallbackUser?.packageTier && isSchoolPackageTier(fallbackUser.packageTier)) {
    return fallbackUser.packageTier;
  }
  if (fallbackUser?.active_pass_type) {
    const passUpper = String(fallbackUser.active_pass_type).trim().toUpperCase();
    if (passUpper === "ATO_ENTERPRISE") return "ATO_ENTERPRISE";
    if (passUpper === "ATO_PRO") return "ATO_PRO";
    if (passUpper === "ATO_COHORT") return "ATO_COHORT";
  }
  const seatLimit = school?.studentSeatLimit ?? fallbackUser?.student_seat_limit;
  return normalizeSchoolPackageTier(school?.packageTier, seatLimit);
}

export function resolveUserPackageTier(
  user?: Partial<UserProfile> | null,
  school?: Partial<RegisteredSchool> | null
): PackageTier {
  if (!user) {
    if (school) return resolveSchoolPackageTier(school, null);
    return "STUDENT_6M";
  }
  if (user.role === "ADMIN") return "ADMIN";

  if (user.role === "ATO_MANAGER") {
    return resolveSchoolPackageTier(school, user);
  }

  // Student belonging to a registered school inherits the school's active package
  if (school && !user.isIndependentStudent) {
    return resolveSchoolPackageTier(school, user);
  }

  if (user.packageTier && user.packageTier in PACKAGE_DEFINITIONS) {
    return user.packageTier;
  }

  const pass = String(user.active_pass_type || "").trim().toUpperCase();
  if (pass === "ATO_ENTERPRISE") return "ATO_ENTERPRISE";
  if (pass === "ATO_PRO") return "ATO_PRO";
  if (pass === "ATO_COHORT" || pass === "ATO_BUNDLE") {
    return resolveSchoolPackageTier(school, user);
  }
  if (pass === "12_MONTH" || pass === "PERPETUAL" || pass === "FULL_ACCESS") {
    return "STUDENT_12M";
  }
  return "STUDENT_6M";
}

export function getPackageDefinition(tier: PackageTier): PackageDefinition {
  return PACKAGE_DEFINITIONS[tier] || PACKAGE_DEFINITIONS.ATO_COHORT;
}

export function getPackageEntitlements(
  user?: Partial<UserProfile> | null,
  school?: Partial<RegisteredSchool> | null
): {
  tier: PackageTier;
  definition: PackageDefinition;
  features: PackageFeatureSet;
  supportPriority: SupportPriorityTier;
  isSchoolTier: boolean;
  isProOrHigher: boolean;
  isEnterprise: boolean;
  unlimitedInstructors: boolean;
} {
  const tier = resolveUserPackageTier(user, school);
  const definition = getPackageDefinition(tier);
  const isSchoolTier = isSchoolPackageTier(tier) || tier === "ADMIN";
  const isEnterprise = tier === "ATO_ENTERPRISE" || tier === "ADMIN";
  const isProOrHigher = tier === "ATO_PRO" || isEnterprise;
  return {
    tier,
    definition,
    features: definition.features,
    supportPriority: definition.supportPriority,
    isSchoolTier,
    isProOrHigher,
    isEnterprise,
    unlimitedInstructors: definition.features.unlimitedInstructorAccounts,
  };
}

export function getMinimumRequiredPackageLabel(
  feature: keyof PackageFeatureSet
): string {
  if (PACKAGE_DEFINITIONS.ATO_COHORT.features[feature]) return "Student Cohort Pass";
  if (PACKAGE_DEFINITIONS.ATO_PRO.features[feature]) return "Flight School Pro";
  return "Academy Enterprise";
}

export function getDefaultSeatsForSchoolTier(tier: SchoolPackageTier): {
  studentSeatLimit: number;
  atoSeatLimit: number;
  unlimitedInstructors: boolean;
} {
  const def = PACKAGE_DEFINITIONS[tier];
  return {
    studentSeatLimit: def.defaultStudentSeats,
    atoSeatLimit: def.defaultInstructorSeats === -1 ? 9999 : def.defaultInstructorSeats,
    unlimitedInstructors: def.defaultInstructorSeats === -1,
  };
}
