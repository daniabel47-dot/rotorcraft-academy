// Automated verification of:
// 1) POF_H Study Overview curated content & interactive labs
// 2) Telemetry math: Study Overview & interactive modules count toward Study Time, NEVER affect Overall/Subject Scores
// 3) Student onboarding tour + Returning-student New Feature Alert & Interactive Modules Tour
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

const ROOT = process.cwd();

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

const localStorageMock = createMemoryStorage();
const sessionStorageMock = createMemoryStorage();
const fetchCalls = [];

const sandbox = {
  window: {
    localStorage: localStorageMock,
    sessionStorage: sessionStorageMock,
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  },
  localStorage: localStorageMock,
  sessionStorage: sessionStorageMock,
  fetch: async (url, init) => {
    fetchCalls.push({ url, body: init?.body ? JSON.parse(init.body) : null });
    return { ok: true, json: async () => ({ success: true }) };
  },
  Event: class Event {
    constructor(type) {
      this.type = type;
    }
  },
  console,
  Date,
  Math,
  Set,
  Map,
  Array,
  Object,
  JSON,
  Promise,
  Number,
  String,
  Boolean,
  Error,
  parseInt,
  parseFloat,
  encodeURIComponent,
};

const moduleCache = new Map();
function loadTsModule(relPath) {
  const absPath = path.join(ROOT, relPath);
  if (moduleCache.has(absPath)) return moduleCache.get(absPath).exports;

  const source = fs.readFileSync(absPath, "utf-8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: absPath,
  });

  const mod = { exports: {} };
  moduleCache.set(absPath, mod);

  const localRequire = (specifier) => {
    if (specifier === "@/lib/userManager") {
      return { UserManager: { getUserById: () => null, updateUser: () => {} } };
    }
    if (specifier === "@/lib/profileManager") {
      return { ProfileManager: { getProfile: () => null, saveProfile: () => {} } };
    }
    if (specifier.startsWith("@/")) {
      const target = path.join("src", specifier.slice(2)) + ".ts";
      return loadTsModule(target);
    }
    if (specifier.startsWith("./")) {
      const target = path.relative(ROOT, path.resolve(path.dirname(absPath), specifier)) + ".ts";
      return loadTsModule(target);
    }
    throw new Error(`Unexpected require: ${specifier}`);
  };

  const fn = vm.runInNewContext(
    `(function(require, module, exports) { ${outputText}\n })`,
    sandbox,
    { filename: absPath }
  );
  fn(localRequire, mod, mod.exports);
  return mod.exports;
}

// 1. Verify POF_H Study Overview is READY and complete
const { POF_OVERVIEW } = loadTsModule("src/lib/data/overviews/pofOverview.ts");
assert.equal(POF_OVERVIEW.code, "POF_H");
assert.equal(POF_OVERVIEW.contentStatus, "READY");
assert.equal(POF_OVERVIEW.customSections.length, 7, "POF_H should have 7 curated sections");
assert.ok(
  POF_OVERVIEW.customSections.some((s) => s.interactiveCalculator === "POF_AIRFLOW_AOA"),
  "POF_H must mount POF_AIRFLOW_AOA interactive lab"
);
assert.ok(
  POF_OVERVIEW.customSections.some((s) => s.interactiveCalculator === "POF_POWER_CURVE"),
  "POF_H must mount POF_POWER_CURVE interactive lab"
);
assert.ok(
  POF_OVERVIEW.customSections.some((s) => Boolean(s.scenarioDrill)),
  "POF_H must include Cyclic Disc Tilt scenario drill"
);
assert.ok(
  POF_OVERVIEW.customSections.every((s) => Boolean(s.quickCheck)),
  "Every POF_H section should include a Quick Check"
);
console.log("[PASS] Step 1: POF_H Study Overview curated content & interactive modules verified");

// 2. Verify Study Time vs Overall Score Math in TelemetryManager
const { TelemetryManager } = loadTsModule("src/lib/telemetry.ts");
const uid = "usr_student_math_test_01";
TelemetryManager.initZeroTelemetry(uid);

// Baseline checks
assert.equal(TelemetryManager.getOverallAverage(uid), 0);
assert.equal(TelemetryManager.getTotalActualStudyHours(uid), 0);
assert.equal(TelemetryManager.getActualStudyDurationForSubject("POF_H", uid), 0);

// Record 30 min in POF_H Study Overview + 30 min in ALW_H Study Overview
TelemetryManager.recordOverviewStudyTime("POF_H", 1800, uid);
TelemetryManager.recordOverviewStudyTime("ALW_H", 1800, uid);

// Study time MUST increase
assert.equal(TelemetryManager.getOverviewStudySecondsForSubject("POF_H", uid), 1800);
assert.equal(TelemetryManager.getActualStudyDurationForSubject("POF_H", uid), 0.5);
assert.equal(TelemetryManager.getTotalActualStudyHours(uid), 1.0);
assert.equal(TelemetryManager.getTotalStudyHours(uid), 1.0);

// Overall Score and Subject Scores MUST remain strictly 0 and untouched!
assert.equal(TelemetryManager.getOverallAverage(uid), 0, "Overview study time MUST NOT affect overall score");
const scoresAfterOverview = TelemetryManager.getSubjectScores(uid);
assert.equal(scoresAfterOverview.POF_H.score, 0, "POF_H score MUST stay 0 after overview study");
assert.equal(scoresAfterOverview.POF_H.totalAnswered, 0, "POF_H totalAnswered MUST stay 0 after overview study");
assert.equal(scoresAfterOverview.POF_H.hours, 0, "subjectScores.hours MUST stay 0 so analytics does not show a fake 0% test score");
assert.equal(Object.keys(TelemetryManager.getSubTopicPerformance(uid)).length, 0);

// Now student answers a real graded POF_H question correctly (100% on POF_H => 100/8 = 12.5% overall)
TelemetryManager.recordQuestionAnswer({
  questionId: "Q_POF_001",
  subjectCode: "POF_H",
  subTopicId: "pof_airflow",
  subTopicName: "Airflow & AOA",
  isCorrect: true,
  timeSpentSeconds: 60,
  userId: uid,
});
const avgBeforeMoreOverview = TelemetryManager.getOverallAverage(uid);
const pofScoreBefore = TelemetryManager.getSubjectScores(uid).POF_H.score;
assert.equal(avgBeforeMoreOverview, 2.5);
assert.equal(pofScoreBefore, 20);

// Record another 60 min in POF_H Study Overview -> study time increases by +1.0 hr, scores stay IDENTICAL
TelemetryManager.recordOverviewStudyTime("POF_H", 3600, uid);
assert.equal(TelemetryManager.getActualStudyDurationForSubject("POF_H", uid), 1.5);
assert.equal(TelemetryManager.getTotalActualStudyHours(uid), 2.0);
assert.equal(
  TelemetryManager.getOverallAverage(uid),
  avgBeforeMoreOverview,
  "Additional overview study time MUST NOT alter Overall Average"
);
assert.equal(
  TelemetryManager.getSubjectScores(uid).POF_H.score,
  pofScoreBefore,
  "Additional overview study time MUST NOT alter POF_H score"
);
console.log("[PASS] Step 2: Study Time vs Overall Score math strictly verified (counts toward Study Time, zero score bleed)");

// 3. Verify Onboarding Tour + Returning-Student New Feature Alert & Interactive Modules Tour
const { NewUserTourManager, ROLE_TOUR_STEPS, STUDENT_NEW_FEATURE_TOUR_STEPS } = loadTsModule(
  "src/lib/newUserTour.ts"
);

assert.ok(
  ROLE_TOUR_STEPS.STUDENT.some((s) => s.route === "/student/subject/POF_H"),
  "Student onboarding tour must showcase POF_H Study Overview"
);
assert.ok(
  ROLE_TOUR_STEPS.STUDENT.some(
    (s) => /study time/i.test(s.howToUse.join(" ")) && /do not affect/i.test(s.howToUse.join(" "))
  ),
  "Student onboarding tour must mention Study Time vs Overall Score rule"
);
assert.ok(
  STUDENT_NEW_FEATURE_TOUR_STEPS.length >= 5 &&
    STUDENT_NEW_FEATURE_TOUR_STEPS.some((s) => s.route === "/student/subject/POF_H") &&
    STUDENT_NEW_FEATURE_TOUR_STEPS.some(
      (s) => /study time/i.test(s.howToUse.join(" ")) && /do not affect/i.test(s.howToUse.join(" "))
    ),
  "Returning-student New Feature Tour must walk through POF_H interactive modules and Study Time vs Score rule"
);

// Brand-new student: sees updated onboarding tour, does NOT get redundant New Feature Alert
const brandNewStudent = {
  id: "usr_new_student_1",
  email: "new.student@rotorcraft.test",
  role: "STUDENT",
  status: "ACTIVE",
  hasCompletedTour: false,
};
NewUserTourManager.prepareLoginSession(brandNewStudent);
assert.equal(NewUserTourManager.isTourActiveForUser(brandNewStudent, "STUDENT"), true);
assert.equal(NewUserTourManager.shouldShowFeatureAlert(brandNewStudent, "STUDENT"), false);
NewUserTourManager.dismissTour(brandNewStudent);
assert.equal(
  NewUserTourManager.shouldShowFeatureAlert(brandNewStudent, "STUDENT"),
  false,
  "Brand-new student who already saw updated onboarding must not see duplicate New Feature Alert"
);

// Returning student who has ALREADY logged in before: sees New Feature Alert!
const returningStudent = {
  id: "usr_returning_student_1",
  email: "returning.student@rotorcraft.test",
  role: "STUDENT",
  status: "ACTIVE",
  hasCompletedTour: true,
};
assert.equal(
  NewUserTourManager.shouldShowFeatureAlert(returningStudent, "STUDENT"),
  true,
  "Returning student who already logged in must see the New Feature Alert"
);

// Launches Interactive Modules Feature Tour
NewUserTourManager.startFeatureTour(returningStudent);
assert.equal(NewUserTourManager.isFeatureTourActiveForUser(returningStudent, "STUDENT"), true);
assert.equal(NewUserTourManager.shouldShowFeatureAlert(returningStudent, "STUDENT"), false);
NewUserTourManager.setFeatureTourStepIndex(returningStudent.id, 3);
assert.equal(NewUserTourManager.getFeatureTourStepIndex(returningStudent.id), 3);
NewUserTourManager.dismissFeatureTour(returningStudent);
assert.equal(NewUserTourManager.isFeatureTourActiveForUser(returningStudent, "STUDENT"), false);
assert.equal(
  NewUserTourManager.shouldShowFeatureAlert(returningStudent, "STUDENT"),
  false,
  "Returning student must not see New Feature Alert again after completing/dismissing"
);
console.log("[PASS] Step 3: Updated Student Onboarding Tour + Returning-Student New Feature Alert & Feature Tour verified");

console.log("\n=== ALL POF_H OVERVIEW, STUDY TIME MATH & FEATURE ALERT TESTS PASSED! ===");
