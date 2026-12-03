import { UserProfile, UserRole } from "@/types";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";

const COMPLETED_TOUR_USERS_KEY = "rotorcraft_completed_tour_users";
const COMPLETED_TOUR_EMAILS_KEY = "rotorcraft_completed_tour_emails";
const ACTIVE_TOUR_USER_KEY = "rotorcraft_active_tour_user_id";
const ACTIVE_TOUR_ROLE_KEY = "rotorcraft_active_tour_role";
const ACTIVE_TOUR_STEP_KEY = "rotorcraft_active_tour_step";
const ACTIVE_BETA_NOTICE_USER_KEY = "rotorcraft_active_beta_notice_user_id";
const ACTIVE_BETA_NOTICE_ROLE_KEY = "rotorcraft_active_beta_notice_role";

// ATO first-login / new-account "Add More Users" onboarding prompt tracking
const SEEN_ATO_ADD_USERS_PROMPT_USERS_KEY = "rotorcraft_seen_ato_add_users_prompt_users";
const SEEN_ATO_ADD_USERS_PROMPT_EMAILS_KEY = "rotorcraft_seen_ato_add_users_prompt_emails";
const ACTIVE_ATO_ADD_USERS_PROMPT_USER_KEY = "rotorcraft_active_ato_add_users_prompt_user_id";

// Returning-student "New Feature Alert" (Study Overview + Interactive Modules) tracking
export const STUDY_OVERVIEW_FEATURE_ALERT_VERSION = "study_overview_interactive_v1";
const SEEN_FEATURE_ALERT_USERS_KEY = `rotorcraft_seen_feature_alert_users_${STUDY_OVERVIEW_FEATURE_ALERT_VERSION}`;
const SEEN_FEATURE_ALERT_EMAILS_KEY = `rotorcraft_seen_feature_alert_emails_${STUDY_OVERVIEW_FEATURE_ALERT_VERSION}`;
const ACTIVE_FEATURE_TOUR_USER_KEY = "rotorcraft_active_feature_tour_user_id";
const ACTIVE_FEATURE_TOUR_STEP_KEY = "rotorcraft_active_feature_tour_step";

/**
 * Beta-phase toggle: when true, every active user sees a "Beta Notification"
 * popup each time they log in (and before the interactive New-User Tour for first-time users).
 */
export const SHOW_PRE_TOUR_BETA_NOTIFICATION = true;
export const SHOW_BETA_NOTIFICATION_ON_LOGIN = SHOW_PRE_TOUR_BETA_NOTIFICATION;

export interface TourStep {
  id: string;
  route: string;
  pageLabel: string;
  sidebarHref?: string;
  title: string;
  subtitle: string;
  description: string;
  howToUse: string[];
  tip?: string;
}

/**
 * Detailed interactive tour launched from the "New Feature Alert" for returning students
 * who have already logged in before.
 */
export const STUDENT_NEW_FEATURE_TOUR_STEPS: TourStep[] = [
  {
    id: "feature-study-overview-hub",
    route: "/student/dashboard",
    sidebarHref: "/student/dashboard",
    pageLabel: "Study Overview",
    title: "New: Curated Study Overview Roadmap",
    subtitle: "Step-by-step ground school guides aligned with your flight training",
    description:
      "Your Study Overview home page organizes all 8 SACAA PPL(H) subjects in the recommended 1-to-8 flight-training sequence — now featuring full curated guides and interactive modules for POF(H), ALW(H), ATG(H), HP(H), MET(H), FPP(H), and NAV(H).",
    howToUse: [
      "Click any subject card (starting with Step 01 · Helicopter Principles of Flight) to open its full interactive Study Overview.",
      "Track your unit completion percentage across every subject alongside your target SACAA exam dates.",
      "Click Next to step straight inside POF(H) and see how to navigate the interactive modules.",
    ],
  },
  {
    id: "feature-pof-navigation",
    route: "/student/subject/POF_H",
    sidebarHref: "/student/dashboard",
    pageLabel: "POF(H) Study Overview",
    title: "Navigating Subject Study Overviews (POF(H) Live!)",
    subtitle: "Sequence switcher, section filters, search & unit checklists",
    description:
      "Each subject overview breaks complex helicopter theory into structured parts with flight-exercise links, comparison tables, and operational cockpit examples.",
    howToUse: [
      "Use the 01–08 Sequence Switcher Strip at the top to jump effortlessly between POF(H), ALW(H), ATG(H), HP(H), MET(H), FPP(H), and NAV(H).",
      "Click any section header to expand or collapse units, or use Search & 'Unreviewed Only' to focus on remaining topics.",
      "Click 'Mark Reviewed' on each section to save your reading progress automatically.",
    ],
  },
  {
    id: "feature-interactive-modules",
    route: "/student/subject/POF_H",
    sidebarHref: "/student/dashboard",
    pageLabel: "Interactive Modules",
    title: "Interactive Labs, Calculators & Scenario Drills",
    subtitle: "Hands-on rotary-wing tools built right into every subject",
    description:
      "Inside each unit you'll find live interactive modules — including POF(H) Airflow/AOA & Power Curve Labs, Cyclic Disc Tilt Scenario Drills, MET ISA & Altimetry Calculators, NAV Wind Triangle & Chart Tools, HP Hypoxia/Illusion Simulators, FPP Density Altitude Labs, and ALW Licensing/Medical Checkers.",
    howToUse: [
      "Drag sliders or tap quick presets (like Hover, V_Y, Best Range, and V_max) to see live aerodynamic and performance readouts.",
      "Click Scenario Drill cards to trace cockpit inputs and required pilot actions step by step.",
      "Tap Key Term flashcards to reveal definitions and test your recall as you study.",
    ],
  },
  {
    id: "feature-study-time-vs-scores",
    route: "/student/subject/POF_H",
    sidebarHref: "/student/dashboard",
    pageLabel: "Quick Checks & Scoring Rules",
    title: "Counts Toward Study Time · Zero Impact on Overall Scores",
    subtitle: "Experiment freely with Quick Checks and interactive labs",
    description:
      "Every unit includes built-in Quick Checks with instant explanations so you can verify understanding as you read — with zero pressure on your official exam average.",
    howToUse: [
      "Active time spent reading Study Overviews and using interactive modules IS automatically calculated into your logged Study Time.",
      "Quick Checks, interactive labs, calculators, and scenario drills do NOT affect your Overall Score, subject mastery bars, or 75% SACAA clearance average.",
      "Only graded Practice Mode, Weak Area Drill, and SACAA Timed Mock questions count toward your exam scores.",
    ],
  },
  {
    id: "feature-notes-and-next-steps",
    route: "/student/subject/POF_H",
    sidebarHref: "/student/dashboard",
    pageLabel: "Notes & Practice Launch",
    title: "Personal Study Notes & Next-Step Shortcuts",
    subtitle: "Keep per-subject notes and transition smoothly into exam practice",
    description:
      "At the bottom of every Subject Study Overview you can save your own personal study notes, step to the next subject in sequence, or launch straight into Practice Mode or the RAG Ground Tutor.",
    howToUse: [
      "Jot down mnemonics, instructor briefings, or tricky formulas in the Personal Study Notes scratchpad — saved per subject.",
      "Use the Previous / Next Subject buttons to progress smoothly through Steps 1 to 8.",
      "Once a subject overview clicks, jump straight into Practice Mode or ask the RAG Ground Tutor any follow-up question.",
    ],
  },
];

export const ROLE_TOUR_STEPS: Record<UserRole, TourStep[]> = {
  STUDENT: [
    {
      id: "student-welcome",
      route: "/student/dashboard",
      sidebarHref: "/student/dashboard",
      pageLabel: "Study Overview",
      title: "Welcome to Rotorcraft Academy!",
      subtitle: "Your SACAA PPL(H) Ground School Study Roadmap",
      description:
        "This quick guided tour will walk you through every page of your Student Portal — including the new interactive Study Overviews, Practice Mode, Timed Mocks, and Readiness Analytics.",
      howToUse: [
        "Use the left sidebar at any time to switch between Study Overview, Practice Mode, Timed Mocks, Analytics, and your account.",
        "Monitor your remaining ground school pass days in the top-right badge and sidebar.",
        "Click Next below to step through each feature — or Skip Tour at any stage.",
      ],
    },
    {
      id: "student-dashboard-subjects",
      route: "/student/dashboard",
      sidebarHref: "/student/dashboard",
      pageLabel: "Study Overview",
      title: "Recommended 8-Subject Study Sequence & Exam Dates",
      subtitle: "Structured to align ground knowledge with your flight exercises",
      description:
        "Your Study Overview lays out the recommended 1-to-8 SACAA PPL(H) syllabus order so each ground subject reinforces what you fly in the cockpit, alongside your target SACAA exam dates and study reminders.",
      howToUse: [
        "Follow the numbered 1–8 syllabus path and click any subject card (such as Step 01 · POF(H)) to open its interactive Subject Study Overview.",
        "Input your target SACAA exam dates (or let your ATO schedule them if you are enrolled through a flight school) to activate automatic 14-day study reminders.",
        "When you're ready to review past exam scores and attempt history, visit Readiness Analytics in the sidebar.",
      ],
    },
    {
      id: "student-subject-overview",
      route: "/student/subject/POF_H",
      sidebarHref: "/student/dashboard",
      pageLabel: "Subject Study Overview",
      title: "Curated Subject Study Overviews (POF(H) & More)",
      subtitle: "Structured theory units, tables & flight-exercise links",
      description:
        "Inside each subject you'll find a curated ground school guide — starting with Helicopter Principles of Flight (POF_H) — organized into expandable units with operational flight examples, reference tables, and personal notes.",
      howToUse: [
        "Switch subjects anytime using the 01–08 Sequence Switcher Strip at the top of the page.",
        "Expand or collapse units, search keywords, filter by 'Unreviewed Only', and click 'Mark Reviewed' to track your reading progress.",
        "Use the Personal Study Notes scratchpad at the bottom to save your own per-subject revision notes.",
      ],
    },
    {
      id: "student-interactive-modules",
      route: "/student/subject/POF_H",
      sidebarHref: "/student/dashboard",
      pageLabel: "Interactive Modules",
      title: "Interactive Labs, Calculators & Quick Checks",
      subtitle: "Counts toward Study Time · Zero impact on Overall Scores",
      description:
        "Study Overviews include hands-on interactive modules — Airflow/AOA & Power Curve Labs, Scenario Drills, Aviation Calculators, Key Term flashcards, and Quick Checks — so you can explore rotary-wing concepts risk-free.",
      howToUse: [
        "Adjust sliders, test presets (Hover, V_Y, Best Range, V_max), explore Scenario Drills, and answer unit Quick Checks for instant explanations.",
        "Your active time in Study Overviews & interactive modules IS automatically calculated into your total Study Time.",
        "Quick Checks and interactive module exercises do NOT affect your Overall Score or 75% SACAA exam readiness average.",
      ],
    },
    {
      id: "student-practice-study",
      route: "/student/practice",
      sidebarHref: "/student/practice",
      pageLabel: "Practice Mode",
      title: "Practice Mode — Untimed Topic Study",
      subtitle: "Learn with instant answer explanations",
      description:
        "Practice Mode lets you study questions at your own pace with immediate feedback on every option (A, B, C, or D), complete with official syllabus references.",
      howToUse: [
        "Filter by Subject and Sub-Topic at the top to focus on one syllabus area at a time.",
        "Select an option and check your answer to read why it is right or wrong.",
        "Spot an issue with a question? Use the Flag Question button to alert instructors.",
      ],
    },
    {
      id: "student-practice-tutor-submit",
      route: "/student/practice",
      sidebarHref: "/student/practice",
      pageLabel: "Practice Mode",
      title: "In-Question RAG Ground Tutor & Session Logging",
      subtitle: "Get instant clarification and record your progress",
      description:
        "While practicing, you can open the built-in RAG Ground Tutor right next to any question and submit completed sets to update your mastery metrics.",
      howToUse: [
        "Click the RAG Ground Tutor button on a question for textbook-grounded explanations.",
        "Navigate across questions with Previous / Next or jump directly through your set.",
        "Click Submit Practice when finished to record your score into your analytics history.",
      ],
    },
    {
      id: "student-mock-exam",
      route: "/student/mock-exam",
      sidebarHref: "/student/mock-exam",
      pageLabel: "SACAA Timed Mock",
      title: "SACAA Timed Mock Exam Simulator",
      subtitle: "Realistic exam conditions with a 75% pass standard",
      description:
        "Test yourself under authentic SACAA exam rules. Questions and answer choices are randomized every sitting with a live countdown timer and no mid-exam hints.",
      howToUse: [
        "Select your target PPL(H) subject and click Start Timed Mock Exam.",
        "Use the Question Grid Navigator to jump between questions and mark items for review.",
        "Submit when done to get your full pass/fail breakdown and review every answer.",
      ],
    },
    {
      id: "student-weak-drill",
      route: "/student/weak-area-drill",
      sidebarHref: "/student/weak-area-drill",
      pageLabel: "Weak Area Drill",
      title: "Weak Area Auto-Drill",
      subtitle: "Automatically targets sub-topics below 75%",
      description:
        "The Weak Area Drill engine scans your past practice and mock exam telemetry to identify every syllabus sub-topic where your accuracy is below the 75% benchmark.",
      howToUse: [
        "Review your prioritized list of weak sub-topics detected from your test history.",
        "Start a focused drill to practice only the questions that raise your lowest scores fastest.",
        "As your accuracy passes 75%, those sub-topics automatically clear from your weak list.",
      ],
    },
    {
      id: "student-ai-tutor",
      route: "/student/ai-tutor",
      sidebarHref: "/student/ai-tutor",
      pageLabel: "RAG Ground Tutor",
      title: "RAG Ground Tutor",
      subtitle: "Helicopter-only answers with verified citations",
      description:
        "Ask any technical, aerodynamic, or regulatory PPL(H) question. The tutor is strictly grounded in helicopter manuals (FAA-H-8083-21B, SACAA syllabi, and Robinson POHs).",
      howToUse: [
        "Type a helicopter question such as autorotation, retreating blade stall, or hover performance.",
        "Check the verified source citations attached beneath every response.",
        "Fixed-wing concepts are filtered out so every answer stays strictly rotary-wing accurate.",
      ],
    },
    {
      id: "student-analytics",
      route: "/student/analytics",
      sidebarHref: "/student/analytics",
      pageLabel: "Readiness Analytics",
      title: "Readiness Analytics & Mastery Bars",
      subtitle: "Visualize exam readiness across all 8 subjects",
      description:
        "Readiness Analytics compares your moving mastery score for each subject against the 75% SACAA clearance threshold and breaks down performance by sub-topic.",
      howToUse: [
        "Scan your 8-subject mastery bars to see which exams are ready for sign-off.",
        "Click any subject name to drill directly into its full chronological attempt history.",
        "Use your sub-topic breakdown to decide what to study before booking your next SACAA sitting.",
      ],
    },
    {
      id: "student-history",
      route: "/student/history/POF_H",
      sidebarHref: "/student/analytics",
      pageLabel: "Subject Test History",
      title: "Detailed Subject Attempt History",
      subtitle: "Track score trends across every sitting",
      description:
        "Each subject has a dedicated history log showing all your Practice, Mock, and Weak Drill attempts in chronological order along with score deltas.",
      howToUse: [
        "Switch between subjects from the dashboard or analytics page to review past attempts.",
        "Check score deltas between sittings to confirm consistent improvement above 75%.",
        "Launch a fresh Practice or Timed Mock session straight from any subject history view.",
      ],
    },
    {
      id: "student-account",
      route: "/student/account",
      sidebarHref: "/student/account",
      pageLabel: "Access & Account",
      title: "Access Pass, Profile & Theme Settings",
      subtitle: "Manage your pilot profile and ground school pass",
      description:
        "Keep your pilot details up to date, review your active pass validity, request extensions from your ATO, and switch between Light and Dark cockpit themes.",
      howToUse: [
        "Click Edit Profile to update your SPL number, primary helicopter type, and flight hours.",
        "Check your remaining pass days or contact your flight school / extend access if running low.",
        "Toggle Light / Dark mode at the bottom of the sidebar whenever you prefer — you're ready to fly!",
      ],
    },
  ],

  ATO_MANAGER: [
    {
      id: "ato-welcome",
      route: "/ato/dashboard",
      sidebarHref: "/ato/dashboard",
      pageLabel: "ATO Overview",
      title: "Welcome to the ATO Supervision Portal!",
      subtitle: "Manage your flight school's PPL(H) ground school cohort",
      description:
        "This quick guided tour walks you through every page of your Flight School Portal so you can enroll students, monitor exam readiness, and issue SACAA sign-offs.",
      howToUse: [
        "Check your live Student Seat and ATO Staff Seat allocations in the top header bar.",
        "Use the Notification Bell in the top-right to track student requests and pass expiry alerts.",
        "Click Next to tour each tool — or Skip Tour at any stage.",
      ],
    },
    {
      id: "ato-dashboard-cohort",
      route: "/ato/dashboard",
      sidebarHref: "/ato/dashboard",
      pageLabel: "ATO Overview",
      title: "Cohort Readiness & Pending Requests",
      subtitle: "Spot exam-ready students and at-risk subjects instantly",
      description:
        "Your Overview Dashboard summarizes your entire school's average pass readiness across all 8 SACAA subjects and surfaces any pending student supervision or extension requests.",
      howToUse: [
        "Click any subject card to inspect how your cohort is performing in that specific PPL(H) exam.",
        "Approve or review pending student seat or pass extension requests directly from the dashboard.",
        "Click a student to open their full Performance Dossier with subject scores and study hours.",
      ],
    },
    {
      id: "ato-students-enroll",
      route: "/ato/students",
      sidebarHref: "/ato/students",
      pageLabel: "Student Roster",
      title: "Student Roster — Enroll & Bulk Import Students",
      subtitle: "Provision single students or upload an entire class",
      description:
        "The Student Roster is your central hub for adding new PPL(H) students to your flight school's seat pool and assigning their active syllabus subjects.",
      howToUse: [
        "Fill out the enrollment form to create a student account and generate ready-to-send credentials.",
        "Need to onboard multiple students? Download the CSV Template and bulk-upload your class.",
        "Choose exactly which of the 8 PPL(H) subjects each student should study.",
      ],
    },
    {
      id: "ato-students-manage",
      route: "/ato/students",
      sidebarHref: "/ato/students",
      pageLabel: "Student Roster",
      title: "Managing Active Students & Dossiers",
      subtitle: "Full control over passes, subjects, and progress",
      description:
        "Every enrolled student card shows their live readiness badge, overall average, days remaining, and quick instructor actions.",
      howToUse: [
        "Inspect any student's Performance Dossier to verify completed mock exams and weak areas.",
        "Edit assigned subjects, copy login credentials, or pause/revoke access whenever needed.",
        "Once a student achieves ≥ 75%, click View Sign-Off to jump straight to their clearance certificate.",
      ],
    },
    {
      id: "ato-reports",
      route: "/ato/reports",
      sidebarHref: "/ato/reports",
      pageLabel: "SACAA Sign-off Reports",
      title: "Official SACAA Ground Clearance Certificates",
      subtitle: "Preview and print exam readiness sign-off PDFs",
      description:
        "Generate branded SACAA PPL(H) Ground School Clearance Certificates documenting a student's verified subject mastery and mock exam readiness.",
      howToUse: [
        "Select an enrolled student from the dropdown at the top of the page.",
        "Verify all required subjects meet the ≥ 75% SACAA passing standard on the certificate preview.",
        "Click Print / Save PDF to export an official sign-off record for your ATO training file.",
      ],
    },
    {
      id: "ato-account-school",
      route: "/ato/account",
      sidebarHref: "/ato/account",
      pageLabel: "ATO Account & Profile",
      title: "Flight School Profile & Seat Pool Management",
      subtitle: "Configure your academy details and request seats",
      description:
        "Use ATO Account & Profile to maintain your school's official accreditation details, manage student pass extensions, and request additional seats.",
      howToUse: [
        "Keep your ATO number, CFI license details, operating airfield, and helicopter fleet accurate.",
        "Switch to the Memberships tab to extend student passes (+30, +90, +180, or +365 days).",
        "Use the Seats tab whenever your school needs additional Student or Instructor seats.",
      ],
    },
    {
      id: "ato-account-subjects-security",
      route: "/ato/account",
      sidebarHref: "/ato/account",
      pageLabel: "ATO Account & Profile",
      title: "Subject Register, Security & Cockpit Theme",
      subtitle: "Fine-tune syllabus assignments and account security",
      description:
        "Control individual student subject registers and update your ATO manager security credentials right from the remaining tabs on this page.",
      howToUse: [
        "Open the Subject Register tab to toggle active PPL(H) subjects for any enrolled cadet.",
        "Use the Security tab to update your password and review your ATO permission level.",
        "Toggle Light / Dark mode from the sidebar footer anytime — you're ready to lead your cohort!",
      ],
    },
  ],

  ADMIN: [
    {
      id: "admin-welcome",
      route: "/admin/dashboard",
      sidebarHref: "/admin/dashboard",
      pageLabel: "Admin Dashboard",
      title: "Welcome to the Super Admin Console!",
      subtitle: "Full platform governance for Rotorcraft Academy",
      description:
        "This guided walkthrough introduces every operational page in the Super Admin Console — from user governance and question CRUD to RAG question drafting and knowledge ingestion.",
      howToUse: [
        "Use the left sidebar to switch between Users, Question Bank, RAG Question Generator, RAG Store, and Settings.",
        "Watch the live badges on sidebar items for total users, flagged questions, and indexed chunks.",
        "Click Next to step through each console module — or Skip Tour at any stage.",
      ],
    },
    {
      id: "admin-dashboard-ops",
      route: "/admin/dashboard",
      sidebarHref: "/admin/dashboard",
      pageLabel: "Admin Dashboard",
      title: "Operations Telemetry, Alerts & Flagged Queue",
      subtitle: "Monitor platform health and student-reported flags",
      description:
        "Your Admin Dashboard aggregates live system counts, active vs paused users, approved questions, and the Flagged Question Audit log.",
      howToUse: [
        "Click the Notification Bell in the top-right to review new signups, seat requests, and pass expiries.",
        "Filter the Flagged Question Audit table by Pending or Resolved to keep exam quality high.",
        "Click directly into any metric card or flagged question to take immediate action.",
      ],
    },
    {
      id: "admin-users-directory",
      route: "/admin/users",
      sidebarHref: "/admin/users",
      pageLabel: "User Management",
      title: "User Management & Account Provisioning",
      subtitle: "Manage Students, ATO Managers, and Administrators",
      description:
        "The User Management directory gives you complete control over every account, flight school affiliation, seat pool limit, and Super ATO privilege on the platform.",
      howToUse: [
        "Search or filter accounts by Role (Student, ATO, Admin), Status, or Flight School.",
        "Provision new users individually with Add User or bulk-import rosters via the CSV template.",
        "Configure ATO seat quotas and toggle Can Add Users or Super ATO permissions per manager.",
      ],
    },
    {
      id: "admin-users-governance",
      route: "/admin/users",
      sidebarHref: "/admin/users",
      pageLabel: "User Management",
      title: "Access Governance & Student Dossiers",
      subtitle: "Extend, pause, revoke, and audit any user",
      description:
        "Quickly adjust any user's access lifecycle, edit assigned PPL(H) subjects, or inspect full student exam telemetry without leaving the directory.",
      howToUse: [
        "Use Pause, Reactivate, Revoke, or Extend Pass controls directly on any user row.",
        "Open a student's Performance Dossier to audit their subject scores and test attempts.",
        "Approve pending seat increase or pass extension requests with instant status sync.",
      ],
    },
    {
      id: "admin-questions",
      route: "/admin/questions",
      sidebarHref: "/admin/questions",
      pageLabel: "Question Bank (CRUD)",
      title: "Question Bank (CRUD) & Flag Resolution",
      subtitle: "Author, edit, bulk-import, and audit exam questions",
      description:
        "Manage the entire SACAA PPL(H) question repository across all 8 subjects, including full option rationales, syllabus citations, and approval states.",
      howToUse: [
        "Filter questions by Subject, Status (Approved, Draft, Deactivated), or Flagged status.",
        "Create single questions, edit existing items, or bulk-import structured JSON/CSV sets.",
        "Review student-flagged questions to fix explanations, resolve flags, or deactivate outdated items.",
      ],
    },
    {
      id: "admin-question-generator",
      route: "/admin/questions/generator",
      sidebarHref: "/admin/questions/generator",
      pageLabel: "RAG Question Generator",
      title: "RAG Question Generator",
      subtitle: "Human-in-the-loop rotary exam drafting pipeline",
      description:
        "Draft new SACAA-aligned helicopter exam questions conforming strictly to the platform schema, review every rationale, and push approved drafts straight into the Question Bank.",
      howToUse: [
        "Choose the target PPL(H) Subject, Difficulty level, and optional topic focus prompt.",
        "Click Generate to produce a 4-option question with detailed explanations and syllabus citation.",
        "Inspect the output and click Push to Question Bank when ready for publication.",
      ],
    },
    {
      id: "admin-knowledge-base",
      route: "/admin/knowledge-base",
      sidebarHref: "/admin/knowledge-base",
      pageLabel: "RAG Knowledge Store",
      title: "RAG Knowledge Store & Manual Ingestion",
      subtitle: "Ground the RAG Ground Tutor in verified helicopter sources",
      description:
        "Upload helicopter manuals, RFMs, and SACAA study notes to expand the RAG Ground Tutor's verified citation store while automatically enforcing rotary-wing isolation.",
      howToUse: [
        "Drag & drop a manual file (or load a verified template) and pick its target PPL(H) subject.",
        "Review the Fixed-Wing Isolation Audit report to verify clean rotary-only ingestion.",
        "Search and filter all indexed knowledge chunks powering student RAG Ground Tutor responses.",
      ],
    },
    {
      id: "admin-account",
      route: "/admin/account",
      sidebarHref: "/admin/account",
      pageLabel: "Admin Settings",
      title: "Administrator Profile & Security Settings",
      subtitle: "Manage your console profile and credentials",
      description:
        "Update your administrator contact information, verify your provisioning permissions, change your console password, and customize your workspace theme.",
      howToUse: [
        "Click Edit Profile to update your name, contact details, or headquarters title.",
        "Update your password anytime using the Security section on this page.",
        "Switch between Light and Dark cockpit themes in the sidebar — you're ready to operate!",
      ],
    },
  ],
};

export class NewUserTourManager {
  private static isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  private static readRecord(key: string): Record<string, string> {
    if (!this.isBrowser()) return {};
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  private static writeRecord(key: string, data: Record<string, string>): void {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  /**
   * Checks whether this user has already accessed the system or completed/skipped their first-login tour.
   * Checks:
   *  1. Explicit hasCompletedTour / tourCompletedAt flags on user object
   *  2. Prior login timestamp (lastLoginAt set to anything other than "Never")
   *  3. Persistent localStorage records by both user ID and normalized email
   *  4. Latest stored UserManager directory record
   */
  public static hasUserSeenTour(user: UserProfile | null | undefined): boolean {
    if (!user || !user.id) return true;
    if (user.hasCompletedTour === true || Boolean(user.tourCompletedAt)) return true;

    // Any user who already has a previous login timestamp has accessed the system before
    if (user.lastLoginAt && user.lastLoginAt !== "Never") return true;

    if (!this.isBrowser()) return true;

    const byId = this.readRecord(COMPLETED_TOUR_USERS_KEY);
    if (byId[user.id]) return true;

    const cleanEmail = (user.email || "").trim().toLowerCase();
    if (cleanEmail) {
      const byEmail = this.readRecord(COMPLETED_TOUR_EMAILS_KEY);
      if (byEmail[cleanEmail]) return true;
    }

    try {
      const latestRecord = UserManager.getUserById(user.id);
      if (
        latestRecord &&
        (latestRecord.hasCompletedTour === true ||
          Boolean(latestRecord.tourCompletedAt) ||
          (latestRecord.lastLoginAt && latestRecord.lastLoginAt !== "Never"))
      ) {
        return true;
      }
    } catch {
      // Ignore directory read errors
    }

    return false;
  }

  /**
   * Permanently records that this user has seen/completed the tour so it will NEVER show again on future logins.
   */
  public static markTourSeenPermanently(user: UserProfile | null | undefined): void {
    if (!user || !user.id || !this.isBrowser()) return;

    const now = new Date().toISOString();

    const byId = this.readRecord(COMPLETED_TOUR_USERS_KEY);
    byId[user.id] = now;
    this.writeRecord(COMPLETED_TOUR_USERS_KEY, byId);

    const cleanEmail = (user.email || "").trim().toLowerCase();
    if (cleanEmail) {
      const byEmail = this.readRecord(COMPLETED_TOUR_EMAILS_KEY);
      byEmail[cleanEmail] = now;
      this.writeRecord(COMPLETED_TOUR_EMAILS_KEY, byEmail);
    }

    try {
      const existing = UserManager.getUserById(user.id);
      if (existing && !existing.hasCompletedTour) {
        UserManager.updateUser(user.id, {
          hasCompletedTour: true,
          tourCompletedAt: now,
        });
      }
    } catch {
      // Safe fallback
    }

    try {
      const activeProfile = ProfileManager.getProfile();
      if (activeProfile && activeProfile.id === user.id && !activeProfile.hasCompletedTour) {
        ProfileManager.saveProfile({
          hasCompletedTour: true,
          tourCompletedAt: now,
        });
      }
    } catch {
      // Safe fallback
    }

    // Directly persist tour completion to the user's server profile file as well
    try {
      fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...user,
          hasCompletedTour: true,
          tourCompletedAt: now,
        }),
      }).catch(() => {});
    } catch {
      // Safe fallback
    }
  }

  private static clearTourOnlySession(): void {
    if (!this.isBrowser()) return;
    try {
      sessionStorage.removeItem(ACTIVE_TOUR_USER_KEY);
      sessionStorage.removeItem(ACTIVE_TOUR_ROLE_KEY);
      sessionStorage.removeItem(ACTIVE_TOUR_STEP_KEY);
    } catch {
      // Ignore
    }
  }

  private static clearBetaNotificationSession(): void {
    if (!this.isBrowser()) return;
    try {
      sessionStorage.removeItem(ACTIVE_BETA_NOTICE_USER_KEY);
      sessionStorage.removeItem(ACTIVE_BETA_NOTICE_ROLE_KEY);
    } catch {
      // Ignore
    }
  }

  private static clearAtoAddUsersPromptSession(): void {
    if (!this.isBrowser()) return;
    try {
      sessionStorage.removeItem(ACTIVE_ATO_ADD_USERS_PROMPT_USER_KEY);
    } catch {
      // Ignore
    }
  }

  /**
   * Returns true if this ATO user has already logged in before or already been shown the
   * first-login / new-account "Add More Users" offer.
   */
  public static hasAtoSeenAddUsersPrompt(user: UserProfile | null | undefined): boolean {
    if (!user || !user.id || user.role !== "ATO_MANAGER") return true;
    if (user.lastLoginAt && user.lastLoginAt !== "Never") return true;
    if (!this.isBrowser()) return true;

    const byId = this.readRecord(SEEN_ATO_ADD_USERS_PROMPT_USERS_KEY);
    if (byId[user.id]) return true;

    const cleanEmail = (user.email || "").trim().toLowerCase();
    if (cleanEmail) {
      const byEmail = this.readRecord(SEEN_ATO_ADD_USERS_PROMPT_EMAILS_KEY);
      if (byEmail[cleanEmail]) return true;
    }

    try {
      const latestRecord = UserManager.getUserById(user.id);
      if (latestRecord && latestRecord.lastLoginAt && latestRecord.lastLoginAt !== "Never") {
        return true;
      }
    } catch {
      // Ignore directory read errors
    }

    return false;
  }

  public static markAtoAddUsersPromptSeenPermanently(user: UserProfile | null | undefined): void {
    if (!user || !user.id || !this.isBrowser()) return;
    const now = new Date().toISOString();
    const byId = this.readRecord(SEEN_ATO_ADD_USERS_PROMPT_USERS_KEY);
    byId[user.id] = now;
    this.writeRecord(SEEN_ATO_ADD_USERS_PROMPT_USERS_KEY, byId);

    const cleanEmail = (user.email || "").trim().toLowerCase();
    if (cleanEmail) {
      const byEmail = this.readRecord(SEEN_ATO_ADD_USERS_PROMPT_EMAILS_KEY);
      byEmail[cleanEmail] = now;
      this.writeRecord(SEEN_ATO_ADD_USERS_PROMPT_EMAILS_KEY, byEmail);
    }
  }

  /**
   * Returns true when an ATO who has just created an account or signed in for the first time
   * should immediately see the "Add More Users" onboarding modal.
   */
  public static isAtoAddUsersPromptActive(
    user: UserProfile | null | undefined,
    portalRole?: UserRole
  ): boolean {
    if (!this.isBrowser() || !user || !user.id) return false;
    if (user.role !== "ATO_MANAGER") return false;
    if (portalRole && portalRole !== "ATO_MANAGER") return false;
    if (user.status === "REVOKED" || user.status === "SUSPENDED") return false;
    if (!UserManager.canUserAddUsers(user)) return false;
    try {
      return sessionStorage.getItem(ACTIVE_ATO_ADD_USERS_PROMPT_USER_KEY) === user.id;
    } catch {
      return false;
    }
  }

  public static dismissAtoAddUsersPrompt(user: UserProfile | null | undefined): void {
    if (user) {
      this.markAtoAddUsersPromptSeenPermanently(user);
    }
    this.clearAtoAddUsersPromptSession();
    if (this.isBrowser()) {
      window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
    }
  }

  /**
   * Called on login / signup.
   * - Queues the per-login Beta Notification for every active user when SHOW_BETA_NOTIFICATION_ON_LOGIN is enabled.
   * - If this is an ATO's very first sign-in or newly created account (and they have permission to add users):
   *   immediately queues the "Add More Users" onboarding modal for this session.
   * - If this is the user's very first access ever: activates the tour for THIS session and immediately persists
   *   permanent completion so any subsequent login or return visit will NEVER show the tour again.
   * - If the user has accessed the system before: clears any active tour session so the tour does not appear,
   *   while keeping the per-login Beta Notification queued.
   */
  public static prepareLoginSession(user: UserProfile | null | undefined): boolean {
    if (!this.isBrowser()) return false;

    if (!user || !user.id || user.status === "REVOKED" || user.status === "SUSPENDED") {
      this.clearSessionTour();
      return false;
    }

    if (SHOW_BETA_NOTIFICATION_ON_LOGIN) {
      try {
        sessionStorage.setItem(ACTIVE_BETA_NOTICE_USER_KEY, user.id);
        sessionStorage.setItem(ACTIVE_BETA_NOTICE_ROLE_KEY, user.role);
      } catch {
        // Ignore sessionStorage errors
      }
    } else {
      this.clearBetaNotificationSession();
    }

    // Immediately offer newly created / first-time ATOs the chance to add more users
    if (
      user.role === "ATO_MANAGER" &&
      UserManager.canUserAddUsers(user) &&
      !this.hasAtoSeenAddUsersPrompt(user)
    ) {
      try {
        sessionStorage.setItem(ACTIVE_ATO_ADD_USERS_PROMPT_USER_KEY, user.id);
      } catch {
        // Ignore sessionStorage errors
      }
      this.markAtoAddUsersPromptSeenPermanently(user);
    } else {
      this.clearAtoAddUsersPromptSession();
    }

    if (this.hasUserSeenTour(user)) {
      // Ensure permanent markers are also written locally so future checks short-circuit immediately
      this.markTourSeenPermanently(user);
      this.clearTourOnlySession();
      window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
      return false;
    }

    try {
      sessionStorage.setItem(ACTIVE_TOUR_USER_KEY, user.id);
      sessionStorage.setItem(ACTIVE_TOUR_ROLE_KEY, user.role);
      sessionStorage.setItem(ACTIVE_TOUR_STEP_KEY, "0");
    } catch {
      // Ignore sessionStorage errors
    }

    // Immediately record permanently so closing the browser, navigating away, or signing in again never replays the tour.
    this.markTourSeenPermanently(user);
    // Brand-new students already see the updated Study Overview & Interactive Modules in their onboarding tour
    if (user.role === "STUDENT") {
      this.markFeatureAlertSeenPermanently(user);
    }

    window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
    return true;
  }

  /**
   * Clears any in-flight login session state (tour, beta notification, feature tour, and ATO add-users prompt).
   */
  public static clearSessionTour(): void {
    if (!this.isBrowser()) return;
    this.clearTourOnlySession();
    this.clearBetaNotificationSession();
    this.clearFeatureTourOnlySession();
    this.clearAtoAddUsersPromptSession();
    window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
  }

  private static clearFeatureTourOnlySession(): void {
    if (!this.isBrowser()) return;
    try {
      sessionStorage.removeItem(ACTIVE_FEATURE_TOUR_USER_KEY);
      sessionStorage.removeItem(ACTIVE_FEATURE_TOUR_STEP_KEY);
    } catch {
      // Ignore
    }
  }

  public static hasUserSeenFeatureAlert(user: UserProfile | null | undefined): boolean {
    if (!user || !user.id) return true;
    const byId = this.readRecord(SEEN_FEATURE_ALERT_USERS_KEY);
    if (byId[user.id]) return true;
    const cleanEmail = (user.email || "").trim().toLowerCase();
    if (cleanEmail) {
      const byEmail = this.readRecord(SEEN_FEATURE_ALERT_EMAILS_KEY);
      if (byEmail[cleanEmail]) return true;
    }
    return false;
  }

  public static markFeatureAlertSeenPermanently(user: UserProfile | null | undefined): void {
    if (!user || !user.id) return;
    const now = new Date().toISOString();
    const byId = this.readRecord(SEEN_FEATURE_ALERT_USERS_KEY);
    byId[user.id] = now;
    this.writeRecord(SEEN_FEATURE_ALERT_USERS_KEY, byId);
    const cleanEmail = (user.email || "").trim().toLowerCase();
    if (cleanEmail) {
      const byEmail = this.readRecord(SEEN_FEATURE_ALERT_EMAILS_KEY);
      byEmail[cleanEmail] = now;
      this.writeRecord(SEEN_FEATURE_ALERT_EMAILS_KEY, byEmail);
    }
  }

  /**
   * Returns true for returning STUDENT users who have already logged in before
   * (i.e. already completed/seen the onboarding tour, not currently in onboarding)
   * and have not yet seen the Study Overview + Interactive Modules "New Feature Alert".
   */
  public static shouldShowFeatureAlert(
    user: UserProfile | null | undefined,
    portalRole?: UserRole
  ): boolean {
    if (!this.isBrowser() || !user || !user.id) return false;
    if (user.role !== "STUDENT") return false;
    if (portalRole && portalRole !== "STUDENT") return false;
    if (user.status === "REVOKED" || user.status === "SUSPENDED") return false;
    if (this.isTourActiveForUser(user, "STUDENT")) return false;
    if (this.isFeatureTourActiveForUser(user, "STUDENT")) return false;
    if (!this.hasUserSeenTour(user)) return false;
    return !this.hasUserSeenFeatureAlert(user);
  }

  public static dismissFeatureAlert(user: UserProfile | null | undefined): void {
    if (user) {
      this.markFeatureAlertSeenPermanently(user);
    }
    window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
  }

  public static startFeatureTour(user: UserProfile | null | undefined): void {
    if (!this.isBrowser() || !user || !user.id) return;
    this.markFeatureAlertSeenPermanently(user);
    try {
      sessionStorage.setItem(ACTIVE_FEATURE_TOUR_USER_KEY, user.id);
      sessionStorage.setItem(ACTIVE_FEATURE_TOUR_STEP_KEY, "0");
    } catch {
      // Ignore
    }
    window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
  }

  public static isFeatureTourActiveForUser(
    user: UserProfile | null | undefined,
    portalRole?: UserRole
  ): boolean {
    if (!this.isBrowser() || !user || !user.id) return false;
    if (user.role !== "STUDENT") return false;
    if (portalRole && portalRole !== "STUDENT") return false;
    if (user.status === "REVOKED" || user.status === "SUSPENDED") return false;
    try {
      return sessionStorage.getItem(ACTIVE_FEATURE_TOUR_USER_KEY) === user.id;
    } catch {
      return false;
    }
  }

  public static getFeatureTourStepIndex(userId: string): number {
    if (!this.isBrowser()) return 0;
    try {
      if (sessionStorage.getItem(ACTIVE_FEATURE_TOUR_USER_KEY) !== userId) return 0;
      const raw = sessionStorage.getItem(ACTIVE_FEATURE_TOUR_STEP_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  public static setFeatureTourStepIndex(userId: string, stepIndex: number): void {
    if (!this.isBrowser()) return;
    try {
      if (sessionStorage.getItem(ACTIVE_FEATURE_TOUR_USER_KEY) === userId) {
        sessionStorage.setItem(ACTIVE_FEATURE_TOUR_STEP_KEY, String(Math.max(0, stepIndex)));
      }
    } catch {
      // Ignore
    }
  }

  public static dismissFeatureTour(user: UserProfile | null | undefined): void {
    if (user) {
      this.markFeatureAlertSeenPermanently(user);
    }
    this.clearFeatureTourOnlySession();
    window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
  }

  public static getFeatureTourSteps(): TourStep[] {
    return STUDENT_NEW_FEATURE_TOUR_STEPS;
  }

  /**
   * Returns true ONLY if the tour was explicitly authorized for this user's first-login session in this role.
   */
  public static isTourActiveForUser(
    user: UserProfile | null | undefined,
    portalRole?: UserRole
  ): boolean {
    if (!this.isBrowser() || !user || !user.id) return false;
    if (user.status === "REVOKED" || user.status === "SUSPENDED") return false;
    try {
      const activeUserId = sessionStorage.getItem(ACTIVE_TOUR_USER_KEY);
      if (activeUserId !== user.id) return false;
      if (portalRole) {
        const activeRole = sessionStorage.getItem(ACTIVE_TOUR_ROLE_KEY);
        if (activeRole && activeRole !== portalRole) return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Returns true when the per-login Beta Notification should be displayed for this
   * user's active login session (both first-time users before the tour and returning users).
   */
  public static isBetaNotificationPending(
    user: UserProfile | null | undefined,
    portalRole?: UserRole
  ): boolean {
    if (!SHOW_BETA_NOTIFICATION_ON_LOGIN) return false;
    if (!this.isBrowser() || !user || !user.id) return false;
    if (user.status === "REVOKED" || user.status === "SUSPENDED") return false;
    try {
      const activeUserId = sessionStorage.getItem(ACTIVE_BETA_NOTICE_USER_KEY);
      if (activeUserId !== user.id) return false;
      if (portalRole) {
        const activeRole = sessionStorage.getItem(ACTIVE_BETA_NOTICE_ROLE_KEY);
        if (activeRole && activeRole !== portalRole) return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Dismisses the per-login Beta Notification for the remainder of this login session.
   * For first-time users, the guided tour remains active and starts immediately afterward.
   */
  public static acknowledgeBetaNotification(userId: string): void {
    if (!this.isBrowser()) return;
    try {
      if (sessionStorage.getItem(ACTIVE_BETA_NOTICE_USER_KEY) === userId) {
        sessionStorage.removeItem(ACTIVE_BETA_NOTICE_USER_KEY);
        sessionStorage.removeItem(ACTIVE_BETA_NOTICE_ROLE_KEY);
      }
    } catch {
      // Ignore
    }
    window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
  }

  public static getSavedStepIndex(userId: string): number {
    if (!this.isBrowser()) return 0;
    try {
      if (sessionStorage.getItem(ACTIVE_TOUR_USER_KEY) !== userId) return 0;
      const raw = sessionStorage.getItem(ACTIVE_TOUR_STEP_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  public static setSavedStepIndex(userId: string, stepIndex: number): void {
    if (!this.isBrowser()) return;
    try {
      if (sessionStorage.getItem(ACTIVE_TOUR_USER_KEY) === userId) {
        sessionStorage.setItem(ACTIVE_TOUR_STEP_KEY, String(Math.max(0, stepIndex)));
      }
    } catch {
      // Ignore
    }
  }

  public static dismissTour(user: UserProfile | null | undefined): void {
    if (user) {
      this.markTourSeenPermanently(user);
    }
    this.clearSessionTour();
  }

  public static getStepsForRole(role: UserRole): TourStep[] {
    return ROLE_TOUR_STEPS[role] || ROLE_TOUR_STEPS.STUDENT;
  }
}
