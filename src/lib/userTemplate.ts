import { UserProfile, UserRole, SubjectCode } from "@/types";
import { UserManager } from "@/lib/userManager";

export const ROTORCRAFT_USER_IMPORT_TEMPLATE_CSV = `# ========================================================================================================
# ROTORCRAFT ACADEMY — SACAA PPL(H) USER IMPORT & ACCESS ENTITLEMENT TEMPLATE
# File: rotorcraft_user_import_template.csv
#
# INSTRUCTIONS:
# 1. Fill in cadet, instructor, or administrator rows below the header row.
# 2. Lines starting with '#' are informational comments and will be ignored during CSV import.
# 3. Save as CSV (UTF-8) before uploading to the Super Admin or ATO Supervision portal.
#
# ========================================================================================================
# USER ROLES & ACCESS KEYS EXPLANATION:
# --------------------------------------------------------------------------------------------------------
# 1. Role: STUDENT
#    - Meaning: Rotary wing flight candidate preparing for SACAA PPL(H) theoretical ground examinations.
#    - Access & Permissions:
#      * Full access to Student Portal (/student/*).
#      * Access to 8 SACAA PPL(H) examination subjects (Principles of Flight, Aircraft Technical,
#        Flight Planning, Air Law, Meteorology, Human Performance, Navigation, Communications).
#      * Unlimited Practice Mode with immediate answer rationales and SACAA CAR references.
#      * Timed SACAA Mock Examination Simulator (75% pass mark threshold, exact CAR Part 61 time allocations).
#      * Weak Area Auto-Drill targeting individual sub-topics where candidate scores < 75%.
#      * Closed-Loop RAG AI Ground Theory Tutor grounded strictly in approved helicopter syllabi.
#      * Personal readiness meters and audit-ready test history.
#    - Security & Constraints:
#      * Strictly bound to single concurrent session (PRD 3.3 audit compliance).
#      * Cannot add, invite, or manage other users.
#      * Strictly blocked from ATO Supervision and Admin consoles.
#
# 2. Role: ATO_MANAGER
#    - Meaning: Flight School Chief Flight Instructor (CFI) or Ground School Training Manager.
#    - Access & Permissions:
#      * Full access to ATO Supervision Portal (/ato/*).
#      * Cohort-wide pass analytics, mock test telemetry, and syllabus deficit radar (subjects < 75%).
#      * Student Roster & dossier inspection for all cadets enrolled under their flight school.
#      * Instant generation & export of SACAA CAR Part 61.02 Ground Theory Readiness Clearance Reports (PDF).
#      * If "Can Add Users" = YES: Can enroll new cadets, allocate seats from flight school bulk pool, and dispatch credential emails.
#      * If "Super ATO" = YES (Admin-authorized privilege): Access to Super ATO Console (/ato/account) to edit flight school profile,
#        operating airfield credentials, grant cadet membership extensions (+30d, +90d, +180d, +365d, perpetual),
#        and reconfigure cadet 8-subject syllabus registers.
#    - Security & Constraints:
#      * Cannot access Platform Super Admin Console (/admin/*).
#      * Cannot edit system question bank or vector knowledge store directly.
#
# 3. Role: ADMIN
#    - Meaning: Platform Super Administrator and System Operations Director.
#    - Access & Permissions:
#      * Full access to Platform Super Admin Console (/admin/*).
#      * User Lifecycle Governance: Full CRUD on all users (create, edit, pause, revoke, restore, delete).
#      * Super ATO Authorization: Authority to toggle Super ATO privileges for any flight school manager.
#      * License Pool Governance: Adjust seat limits and extend/revoke access validity.
#      * Question Bank Management: Full CRUD across all 8 SACAA subjects.
#      * AI Question Generator: Generate scenario-based rotary wing questions with verified CAR distractors.
#      * RAG Vector Knowledge Base: Ingest syllabus PDFs, manage knowledge chunks, and test semantic retrieval.
#      * Flagged Questions Workflow: Review cadet-reported questions, verify citations, and apply errata.
#    - Security & Constraints:
#      * If "Can Add Users" = NO, this specific admin cannot create new user accounts.
#
# ========================================================================================================
# TEMPLATE COLUMN DEFINITIONS:
# --------------------------------------------------------------------------------------------------------
# 1.  Name: Full Name of the user (e.g. "Johan Botha" or "Capt. Daniel Du Preez"). Required.
# 2.  Email: Unique email address used for system authentication. Required.
# 3.  Role: System access key. Allowed values: STUDENT | ATO_MANAGER | ADMIN. Required.
# 4.  Password: Initial account password (defaults to "Rotorcraft2026!" if left blank).
# 5.  Flight School: Name of the Approved Training Organization (ATO) or administrative division.
# 6.  SPL Number: Student Pilot License / CPL license number (or "SACAA-SPL-PENDING").
# 7.  Phone: Contact telephone number in international or local format (e.g. "+27 82 456 7890").
# 8.  Pass Type: License validity tier. Allowed: 6_MONTH | 12_MONTH | ATO_BUNDLE | ENTERPRISE | ADMIN.
# 9.  Can Add Users: Permission key to enroll other users. Allowed: YES | NO (or TRUE | FALSE).
# 10. Super ATO: Admin-elevated privilege key for ATO managers. Allowed: YES | NO (or TRUE | FALSE).
# 11. Assigned Subjects: Subjects assigned to candidate. Use "ALL" or semicolon-separated codes
#     (e.g. "POF_H;ATG_H;FPP_H;ALW_H;MET_H;HP_H;NAV_H;COM_H").
# ========================================================================================================
Name,Email,Role,Password,Flight School,SPL Number,Phone,Pass Type,Can Add Users,Super ATO,Assigned Subjects
Johan Botha,johan.b@example.co.za,STUDENT,Rotorcraft2026!,Pretoria Helicopter Training Academy [ATO 0184],SACAA-SPL-102938,+27 82 456 7890,6_MONTH,NO,NO,ALL
Anika Nel,anika.nel@capetownheli.co.za,STUDENT,Rotorcraft2026!,Cape Town Helicopters Flight Training [ATO 0033],SACAA-SPL-104882,+27 71 345 6789,12_MONTH,NO,NO,ALL
Capt. Daniel Du Preez,cfi@capetownheli.co.za,ATO_MANAGER,Rotorcraft2026!,Cape Town Helicopters Flight Training [ATO 0033],SACAA-CPL-H-055123,+27 83 111 2233,ATO_BUNDLE,YES,YES,ALL
Ground School Admin,admin@durbanheli.co.za,ATO_MANAGER,Rotorcraft2026!,Durban Helicopter Flight School [ATO 0210],SACAA-ATO-SEC-091,+27 84 222 3344,ATO_BUNDLE,YES,NO,ALL
Operations Director,director@rotorcraftacademy.com,ADMIN,Rotorcraft2026!,SACAA Regulatory Operations Division,N/A,+27 11 800 2000,ADMIN,YES,NO,ALL`;

export interface RoleKeyDefinition {
  role: UserRole;
  title: string;
  badge: string;
  badgeClass: string;
  meaning: string;
  accessList: string[];
  restrictions: string[];
}

export const USER_ROLE_KEY_DEFINITIONS: RoleKeyDefinition[] = [
  {
    role: "STUDENT",
    title: "PPL(H) Ground School Cadet",
    badge: "STUDENT",
    badgeClass: "bg-cyan-100 dark:bg-cyan-950/70 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800",
    meaning: "Rotary wing candidate undergoing theoretical ground preparation for SACAA PPL(H) examinations.",
    accessList: [
      "Student Portal (/student/*) access and personal readiness overview",
      "All 8 SACAA PPL(H) examination subject practice engines",
      "Unlimited Practice Mode with instant answer rationales & SACAA CAR citations",
      "Timed SACAA Mock Examination Simulator (exact CAR Part 61 question limits & time allocations)",
      "Weak Area Auto-Drill generator targeting sub-topics scoring below 75%",
      "Closed-Loop RAG AI Ground Theory Tutor assistant (grounded in approved helicopter syllabi)",
      "Personal readiness score meter, exam preparedness audit log, and weakness diagnostics",
    ],
    restrictions: [
      "Strictly bound to 1 concurrent active session (PRD 3.3 audit compliance)",
      "Cannot create, edit, or invite other users (Can Add Users = NO)",
      "Strictly blocked from ATO Supervision (/ato/*) and Admin (/admin/*) portals",
    ],
  },
  {
    role: "ATO_MANAGER",
    title: "Flight School Chief Flight Instructor (CFI) / Ground School Manager",
    badge: "ATO_MANAGER",
    badgeClass: "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    meaning: "Flight school Chief Flight Instructor (CFI) or ground school manager supervising a cadet cohort.",
    accessList: [
      "ATO Supervision Portal (/ato/*) cohort command dashboard",
      "Cohort average pass telemetry and syllabus deficit radar (subjects < 75%)",
      "Student Roster dossiers, test history, mock performance, and study time inspection",
      "Instant generation and export of SACAA CAR Part 61.02 Ground Theory Readiness Clearance Reports (PDF)",
      "Cadet credential email dispatch with login instructions and access validity notice",
      "User Provisioning: If 'Can Add Users' is YES, can enroll new cadets from flight school seat pool",
      "Super ATO Console (/ato/account): If 'Super ATO' is YES (Admin-authorized), can edit flight school institutional credentials, grant cadet membership extensions (+30d, +90d, +180d, +365d, perpetual), and reconfigure cadet 8-subject syllabus registers",
    ],
    restrictions: [
      "Cannot access Platform Super Admin Console (/admin/*)",
      "Cannot edit global question bank or RAG vector knowledge store directly",
    ],
  },
  {
    role: "ADMIN",
    title: "Platform Super Administrator / Operations Executive",
    badge: "ADMIN",
    badgeClass: "bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-800",
    meaning: "Platform operations director and regulatory compliance executive with unrestricted system governance.",
    accessList: [
      "Platform Super Admin Console (/admin/*) governance dashboard",
      "Full User Lifecycle Governance: Create, edit, pause, revoke, restore, or delete users across all 3 roles",
      "Super ATO Authorization: Elevate or revoke Super ATO governance privileges for any ATO manager",
      "License Pool Management: Allocate seat quotas and manage institutional validity tiers",
      "Question Bank Management: Full CRUD across all 8 SACAA subjects",
      "AI Question Generator: Produce scenario-based rotary wing questions with CAR distractors and rationales",
      "RAG Vector Knowledge Base: Ingest syllabus PDFs, manage chunk citations, and audit semantic retrieval",
      "Flagged Question Review & Errata Workflow: Review cadet-reported questions and update questions",
    ],
    restrictions: [
      "If 'Can Add Users' is toggled to NO, this specific admin cannot create new user records",
    ],
  },
];

export interface ColumnDefinition {
  header: string;
  required: boolean;
  allowedValues: string;
  description: string;
}

export const TEMPLATE_COLUMNS: ColumnDefinition[] = [
  {
    header: "Name",
    required: true,
    allowedValues: "Text string (e.g. Johan Botha)",
    description: "Full legal or aviation name of the candidate, instructor, or administrator.",
  },
  {
    header: "Email",
    required: true,
    allowedValues: "Valid email (e.g. johan.b@example.co.za)",
    description: "Unique email address used for portal login authentication and notification dispatch.",
  },
  {
    header: "Role",
    required: true,
    allowedValues: "STUDENT | ATO_MANAGER | ADMIN",
    description: "Primary system access key defining portal routing and role-based permissions.",
  },
  {
    header: "Password",
    required: false,
    allowedValues: "Password string (min 6 chars)",
    description: "Initial portal password. If left empty, defaults to 'Rotorcraft2026!'.",
  },
  {
    header: "Flight School",
    required: false,
    allowedValues: "ATO Name & Number string",
    description: "Associated Approved Training Organization (ATO) or administrative division.",
  },
  {
    header: "SPL Number",
    required: false,
    allowedValues: "SACAA-SPL-XXXXXX or license ID",
    description: "Student Pilot License or CPL reference number (defaults to 'SACAA-SPL-PENDING').",
  },
  {
    header: "Phone",
    required: false,
    allowedValues: "Phone string (e.g. +27 82 456 7890)",
    description: "Contact telephone number for emergency notifications and SMS alerts.",
  },
  {
    header: "Pass Type",
    required: false,
    allowedValues: "6_MONTH | 12_MONTH | ATO_BUNDLE | ENTERPRISE | ADMIN",
    description: "License validity tier: 6_MONTH (180d), 12_MONTH (365d), ATO_BUNDLE, ENTERPRISE, ADMIN.",
  },
  {
    header: "Can Add Users",
    required: false,
    allowedValues: "YES | NO (or TRUE | FALSE)",
    description: "Permission toggle determining whether this user can enroll/invite additional users.",
  },
  {
    header: "Super ATO",
    required: false,
    allowedValues: "YES | NO (or TRUE | FALSE)",
    description: "Admin-authorized privilege granting ATO managers access to /ato/account (extensions, subject register).",
  },
  {
    header: "Assigned Subjects",
    required: false,
    allowedValues: "ALL or semicolon codes (e.g. POF_H;ATG_H)",
    description: "Syllabus subjects enabled for candidate: 'ALL' or codes from POF_H, ATG_H, FPP_H, ALW_H, MET_H, HP_H, NAV_H, COM_H.",
  },
];

export function downloadUserImportTemplate(): void {
  const blob = new Blob([ROTORCRAFT_USER_IMPORT_TEMPLATE_CSV], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "rotorcraft_user_import_template.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * RFC-4180 Compliant CSV Line Parser
 */
export function parseCSVToRows(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let insideQuotes = false;
  let i = 0;

  while (i < text.length) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        i += 2;
        continue;
      } else {
        insideQuotes = !insideQuotes;
        i++;
        continue;
      }
    }

    if (char === "," && !insideQuotes) {
      currentRow.push(currentField.trim());
      currentField = "";
      i++;
      continue;
    }

    if ((char === "\r" || char === "\n") && !insideQuotes) {
      if (char === "\r" && nextChar === "\n") {
        i++;
      }
      currentRow.push(currentField.trim());
      if (currentRow.some((f) => f.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
      i++;
      continue;
    }

    currentField += char;
    i++;
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((f) => f.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}
