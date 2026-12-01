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
        "This quick guided tour will walk you through every page of your Student Portal so you know exactly how to follow the recommended study sequence, schedule target SACAA exam dates, and track your exam readiness.",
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
        "Follow the numbered 1–8 syllabus path and click any subject to open its dedicated Subject Overview guide.",
        "Input your target SACAA exam dates (or let your ATO schedule them if you are enrolled through a flight school) to activate automatic 14-day study reminders.",
        "When you're ready to review past exam scores and attempt history, visit Readiness Analytics in the sidebar.",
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

  /**
   * Called on login / signup.
   * - Queues the per-login Beta Notification for every active user when SHOW_BETA_NOTIFICATION_ON_LOGIN is enabled.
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

    window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
    return true;
  }

  /**
   * Clears any in-flight login session state (both tour and beta notification, e.g. when signing out or dismissing).
   */
  public static clearSessionTour(): void {
    if (!this.isBrowser()) return;
    this.clearTourOnlySession();
    this.clearBetaNotificationSession();
    window.dispatchEvent(new Event("rotorcraft_tour_state_changed"));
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
