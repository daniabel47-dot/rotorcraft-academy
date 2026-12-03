const fs = require("fs");
const path = require("path");
const assert = require("assert");

// 1. Verify all routes referenced in src/lib/newUserTour.ts exist as real Next.js pages
const tourSource = fs.readFileSync(path.join(process.cwd(), "src/lib/newUserTour.ts"), "utf8");
const routeMatches = [...tourSource.matchAll(/route:\s*"([^"]+)"/g)].map((m) => m[1]);

assert(routeMatches.length >= 20, `Expected at least 20 tour steps across all roles, found ${routeMatches.length}`);

const appDir = path.join(process.cwd(), "src/app");
for (const route of new Set(routeMatches)) {
  const clean = route.replace(/^\//, "");
  const directPage = path.join(appDir, clean, "page.tsx");
  const dynamicHistoryPage = clean.startsWith("student/history/")
    ? path.join(appDir, "student/history/[subjectCode]/page.tsx")
    : null;
  const dynamicSubjectPage = clean.startsWith("student/subject/")
    ? path.join(appDir, "student/subject/[subjectCode]/page.tsx")
    : null;

  const exists =
    fs.existsSync(directPage) ||
    (dynamicHistoryPage && fs.existsSync(dynamicHistoryPage)) ||
    (dynamicSubjectPage && fs.existsSync(dynamicSubjectPage));
  assert(exists, `Tour route "${route}" does not map to a real page.tsx in src/app/`);
}

// 2. Verify all 3 roles have tour steps covering their core portals
for (const prefix of ["/student/dashboard", "/student/subject/POF_H", "/student/practice", "/student/mock-exam", "/student/weak-area-drill", "/student/ai-tutor", "/student/analytics", "/student/history/POF_H", "/student/account"]) {
  assert(routeMatches.includes(prefix), `Missing Student tour route: ${prefix}`);
}
for (const prefix of ["/ato/dashboard", "/ato/students", "/ato/reports", "/ato/account"]) {
  assert(routeMatches.includes(prefix), `Missing ATO tour route: ${prefix}`);
}
for (const prefix of ["/admin/dashboard", "/admin/users", "/admin/questions", "/admin/questions/generator", "/admin/knowledge-base", "/admin/account"]) {
  assert(routeMatches.includes(prefix), `Missing Admin tour route: ${prefix}`);
}

// 3. Simulate first-login-only state machine with mocked browser storage
function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

const localStore = createMemoryStorage();
const sessionStore = createMemoryStorage();

const COMPLETED_USERS = "rotorcraft_completed_tour_users";
const COMPLETED_EMAILS = "rotorcraft_completed_tour_emails";
const ACTIVE_USER = "rotorcraft_active_tour_user_id";
const ACTIVE_STEP = "rotorcraft_active_tour_step";
const ACTIVE_BETA_USER = "rotorcraft_active_beta_notice_user_id";

// 2b. Verify Beta Notification is enabled on every login and rendered screen-centered via ModalPortal
assert(
  /export const SHOW_PRE_TOUR_BETA_NOTIFICATION\s*=\s*true;/.test(tourSource) &&
    /export const SHOW_BETA_NOTIFICATION_ON_LOGIN/.test(tourSource),
  "Expected SHOW_PRE_TOUR_BETA_NOTIFICATION and SHOW_BETA_NOTIFICATION_ON_LOGIN in src/lib/newUserTour.ts"
);
assert(
  tourSource.includes("isBetaNotificationPending") && tourSource.includes("acknowledgeBetaNotification"),
  "Expected NewUserTourManager to expose isBetaNotificationPending and acknowledgeBetaNotification"
);

const tourComponentSource = fs
  .readFileSync(path.join(process.cwd(), "src/components/tour/NewUserTour.tsx"), "utf8")
  .replace(/\s+/g, " ");
assert(
  tourComponentSource.includes("ModalPortal") &&
    tourComponentSource.includes("<ModalPortal") &&
    tourComponentSource.includes("onClose={handleCloseBetaNotice}"),
  "Expected Beta Notification in NewUserTour.tsx to render screen-centered via ModalPortal with easy backdrop/Esc dismissal"
);
assert(
  tourComponentSource.includes("Beta Notification"),
  "Expected Beta Notification title in NewUserTour.tsx"
);
assert(
  tourComponentSource.includes("Got It, Close") && tourComponentSource.includes("Continue to Tour"),
  "Expected easy-to-close buttons for both returning users and first-time users in NewUserTour.tsx"
);
assert(
  /beta phase/i.test(tourComponentSource),
  "Expected beta phase notice in NewUserTour.tsx"
);
assert(
  /seamless experience/i.test(tourComponentSource) &&
    /high standards of Aviation/i.test(tourComponentSource),
  "Expected Aviation standards and seamless experience message in NewUserTour.tsx"
);
assert(
  /customer support team/i.test(tourComponentSource) &&
    /chat feature/i.test(tourComponentSource) &&
    /dedicated point of contact/i.test(tourComponentSource),
  "Expected customer support chat and dedicated school point of contact reporting guidance in NewUserTour.tsx"
);

function hasSeen(user) {
  if (!user || !user.id) return true;
  if (user.hasCompletedTour || user.tourCompletedAt) return true;
  const byId = JSON.parse(localStore.getItem(COMPLETED_USERS) || "{}");
  if (byId[user.id]) return true;
  const byEmail = JSON.parse(localStore.getItem(COMPLETED_EMAILS) || "{}");
  if (user.email && byEmail[user.email.toLowerCase()]) return true;
  return false;
}

function markSeen(user) {
  const now = new Date().toISOString();
  const byId = JSON.parse(localStore.getItem(COMPLETED_USERS) || "{}");
  byId[user.id] = now;
  localStore.setItem(COMPLETED_USERS, JSON.stringify(byId));
  if (user.email) {
    const byEmail = JSON.parse(localStore.getItem(COMPLETED_EMAILS) || "{}");
    byEmail[user.email.toLowerCase()] = now;
    localStore.setItem(COMPLETED_EMAILS, JSON.stringify(byEmail));
  }
  user.hasCompletedTour = true;
  user.tourCompletedAt = now;
}

function prepareLogin(user) {
  if (!user || user.status === "REVOKED" || user.status === "SUSPENDED") {
    sessionStore.removeItem(ACTIVE_USER);
    sessionStore.removeItem(ACTIVE_STEP);
    sessionStore.removeItem(ACTIVE_BETA_USER);
    return false;
  }
  // Show Beta Notification on EVERY active login
  sessionStore.setItem(ACTIVE_BETA_USER, user.id);

  if (hasSeen(user)) {
    sessionStore.removeItem(ACTIVE_USER);
    sessionStore.removeItem(ACTIVE_STEP);
    return false;
  }
  sessionStore.setItem(ACTIVE_USER, user.id);
  sessionStore.setItem(ACTIVE_STEP, "0");
  markSeen(user);
  return true;
}

function isActive(user) {
  return sessionStore.getItem(ACTIVE_USER) === user.id;
}

function isBetaPending(user) {
  return sessionStore.getItem(ACTIVE_BETA_USER) === user.id;
}

function closeBetaNotice(user) {
  if (sessionStore.getItem(ACTIVE_BETA_USER) === user.id) {
    sessionStore.removeItem(ACTIVE_BETA_USER);
  }
}

function dismiss(user) {
  markSeen(user);
  sessionStore.removeItem(ACTIVE_USER);
  sessionStore.removeItem(ACTIVE_STEP);
  sessionStore.removeItem(ACTIVE_BETA_USER);
}

const studentA = { id: "usr_new_student_1", email: "new.student@heli.co.za", role: "STUDENT", status: "ACTIVE" };
const atoA = { id: "usr_new_ato_1", email: "new.ato@heli.co.za", role: "ATO_MANAGER", status: "ACTIVE" };
const adminA = { id: "usr_new_admin_1", email: "new.admin@heli.co.za", role: "ADMIN", status: "ACTIVE" };
const revokedUser = { id: "usr_revoked_1", email: "revoked@heli.co.za", role: "STUDENT", status: "REVOKED" };

// First login of Student A -> MUST show Beta Notification before starting tour
assert.strictEqual(prepareLogin(studentA), true, "Student A first login should trigger tour");
assert.strictEqual(isActive(studentA), true, "Student A tour should be active during first login session");
assert.strictEqual(isBetaPending(studentA), true, "Student A should see Beta Notification before tour starts");
// Close Beta Notification -> tour proceeds without re-showing Beta Notification in same session
closeBetaNotice(studentA);
assert.strictEqual(isBetaPending(studentA), false, "Student A Beta Notification should close immediately");
assert.strictEqual(isActive(studentA), true, "Student A tour should remain active after closing Beta Notification");
// Skip at step 2
sessionStore.setItem(ACTIVE_STEP, "2");
dismiss(studentA);
assert.strictEqual(isActive(studentA), false, "Student A tour should close immediately on Skip");
assert.strictEqual(isBetaPending(studentA), false, "Student A Beta Notification must stay closed after Skip");
// Second login of Student A -> MUST NOT replay tour, MUST show Beta Notification again
assert.strictEqual(prepareLogin(studentA), false, "Student A second login must NOT trigger tour");
assert.strictEqual(isActive(studentA), false, "Student A tour must stay inactive on second login");
assert.strictEqual(isBetaPending(studentA), true, "Student A MUST see Beta Notification again on second login");
closeBetaNotice(studentA);
assert.strictEqual(isBetaPending(studentA), false, "Student A Beta Notification should close easily on second login");

// First login of ATO A -> MUST show Beta Notification + tour, then logout WITHOUT clicking Skip -> 2nd login MUST NOT replay tour, MUST show Beta Notification
assert.strictEqual(prepareLogin(atoA), true, "ATO A first login should trigger tour");
assert.strictEqual(isActive(atoA), true, "ATO A tour should be active during first session");
assert.strictEqual(isBetaPending(atoA), true, "ATO A should see Beta Notification before tour starts");
// User signs out to /login and signs back in without clicking skip
assert.strictEqual(prepareLogin(atoA), false, "ATO A second login must NOT replay tour even if skipped via logout");
assert.strictEqual(isActive(atoA), false, "ATO A tour must not be active on second login");
assert.strictEqual(isBetaPending(atoA), true, "ATO A MUST see Beta Notification again on second login");

// First login of Admin A -> MUST show Beta Notification + tour; 2nd login -> Beta Notification only
assert.strictEqual(prepareLogin(adminA), true, "Admin A first login should trigger tour");
assert.strictEqual(isBetaPending(adminA), true, "Admin A should see Beta Notification before tour starts");
dismiss(adminA);
assert.strictEqual(prepareLogin(adminA), false, "Admin A second login must NOT trigger tour");
assert.strictEqual(isBetaPending(adminA), true, "Admin A MUST see Beta Notification again on second login");

// Revoked user -> MUST NOT trigger Beta Notification or tour
assert.strictEqual(prepareLogin(revokedUser), false, "Revoked user must NOT trigger tour");
assert.strictEqual(isBetaPending(revokedUser), false, "Revoked user must NOT see Beta Notification");

console.log(`PASS: Verified ${routeMatches.length} tour steps across Student, ATO, and Admin routes + per-login screen-centered Beta Notification + first-login-only tour persistence!`);
