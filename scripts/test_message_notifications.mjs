// Automated verification of Message Notifications (Device Notification API, Service Worker,
// Web Audio chime synthesizer, high-visibility pop-up center wiring, and alert routing)
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

const ROOT = process.cwd();

// 1. Verify static assets exist and are valid
const swPath = path.join(ROOT, "public", "notification-sw.js");
const iconPath = path.join(ROOT, "public", "notification-icon.png");
const badgePath = path.join(ROOT, "public", "notification-badge.png");

assert.ok(fs.existsSync(swPath), "public/notification-sw.js must exist");
assert.ok(fs.existsSync(iconPath), "public/notification-icon.png must exist");
assert.ok(fs.existsSync(badgePath), "public/notification-badge.png must exist");

const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
assert.ok(fs.readFileSync(iconPath).subarray(0, 8).equals(pngSig), "notification-icon.png must be a valid PNG");
assert.ok(fs.readFileSync(badgePath).subarray(0, 8).equals(pngSig), "notification-badge.png must be a valid PNG");
const swSource = fs.readFileSync(swPath, "utf-8");
assert.match(swSource, /notificationclick/, "Service Worker must handle notificationclick");
assert.doesNotMatch(swSource, /addEventListener\(\s*["']fetch["']/, "Service Worker must NOT intercept fetch requests");
console.log("[PASS] Step 1: Service Worker & PNG notification icons verified");

// 2. Verify all 3 portal layouts mount MessageNotificationCenter
for (const rel of [
  "src/app/admin/layout.tsx",
  "src/app/ato/layout.tsx",
  "src/app/student/layout.tsx",
]) {
  const src = fs.readFileSync(path.join(ROOT, rel), "utf-8");
  assert.match(src, /MessageNotificationCenter/, `${rel} must mount MessageNotificationCenter`);
}
console.log("[PASS] Step 2: Admin, ATO, and Student layouts all mount MessageNotificationCenter");

// 3. Load and execute real TypeScript modules with mocked browser globals
const storageMap = new Map();
const localStorageMock = {
  getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
  setItem: (k, v) => storageMap.set(k, String(v)),
  removeItem: (k) => storageMap.delete(k),
  clear: () => storageMap.clear(),
};

let oscStarts = 0;
let vibrateCalls = [];
let swShowNotificationCalls = [];
let directNotificationCalls = [];
const dispatchedEvents = [];

class MockOscillator {
  constructor() {
    this.type = "sine";
    this.frequency = { setValueAtTime: () => {} };
  }
  connect() {}
  start() {
    oscStarts += 1;
  }
  stop() {}
}

class MockGain {
  constructor() {
    this.gain = {
      setValueAtTime: () => {},
      linearRampToValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
    };
  }
  connect() {}
}

class MockAudioContext {
  constructor() {
    this.state = "running";
    this.currentTime = 1.0;
    this.destination = {};
  }
  createGain() {
    return new MockGain();
  }
  createOscillator() {
    return new MockOscillator();
  }
  createBuffer() {
    return {};
  }
  createBufferSource() {
    return { connect() {}, start() {} };
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
}

class MockNotification {
  static permission = "granted";
  static requestPermission = async () => "granted";
  constructor(title, options) {
    this.title = title;
    this.options = options;
    directNotificationCalls.push({ title, options });
  }
  close() {}
}

let swEnabled = true;
const navigatorMock = {
  vibrate: (pattern) => {
    vibrateCalls.push(pattern);
    return true;
  },
  serviceWorker: {
    register: async () =>
      swEnabled
        ? {
            showNotification: async (title, options) => {
              swShowNotificationCalls.push({ title, options });
            },
          }
        : null,
    getRegistration: async () =>
      swEnabled
        ? {
            showNotification: async (title, options) => {
              swShowNotificationCalls.push({ title, options });
            },
          }
        : null,
  },
};

const documentMock = {
  visibilityState: "visible",
  hasFocus: () => true,
};

const windowMock = {
  localStorage: localStorageMock,
  AudioContext: MockAudioContext,
  Notification: MockNotification,
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: (ev) => {
    dispatchedEvents.push(ev);
    return true;
  },
  focus: () => {},
};

const sandbox = {
  window: windowMock,
  document: documentMock,
  navigator: navigatorMock,
  localStorage: localStorageMock,
  Notification: MockNotification,
  CustomEvent: class CustomEvent {
    constructor(type, init) {
      this.type = type;
      this.detail = init?.detail;
    }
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
  encodeURIComponent,
  setTimeout,
  clearTimeout,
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
      return {
        UserManager: {
          canUseLiveSupportChat: (user) => {
            if (!user) return false;
            if (user.role === "ADMIN") return false;
            if (typeof user.canUseLiveSupportChat === "boolean") {
              return user.canUseLiveSupportChat;
            }
            return user.createdByRole !== "ATO_MANAGER";
          },
        },
      };
    }
    if (specifier.startsWith("@/")) {
      const target = path.join("src", specifier.slice(2)) + ".ts";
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

const engineMod = loadTsModule("src/lib/messageNotificationEngine.ts");
const { extractIncomingMessageAlerts, MessageNotificationEngine } = engineMod;

// Test actors
const daniAdmin = {
  id: "usr_super_admin_dani",
  name: "Dani Abel",
  email: "daniabel47@gmail.com",
  role: "ADMIN",
  status: "ACTIVE",
  canAccessLiveChat: true,
};

const supportAdmin2 = {
  id: "usr_admin_support_02",
  name: "Support Agent Two",
  email: "support2@rotorcraft.co.za",
  role: "ADMIN",
  status: "ACTIVE",
  canAccessLiveChat: true,
};

const eligibleStudent = {
  id: "usr_student_direct_01",
  name: "Direct Student Pilot",
  email: "direct.pilot@rotorcraft.test",
  role: "STUDENT",
  status: "ACTIVE",
  canUseLiveSupportChat: true,
};

const atoStudentBlocked = {
  id: "usr_student_ato_01",
  name: "ATO Cadet Blocked",
  email: "ato.cadet@school.test",
  role: "STUDENT",
  status: "ACTIVE",
  createdByRole: "ATO_MANAGER",
  canUseLiveSupportChat: false,
};

const sampleState = {
  threads: [
    {
      id: "chat_usr_student_direct_01",
      userId: eligibleStudent.id,
      userName: eligibleStudent.name,
      userEmail: eligibleStudent.email,
      userRole: "STUDENT",
      flightSchool: "Rotorcraft Flight School",
      status: "OPEN",
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:05:00.000Z",
      lastMessageAt: "2026-12-01T10:05:00.000Z",
      lastMessagePreview: "My mock exam timer froze!",
      lastMessageBy: "USER",
      unreadForAdmin: true,
      unreadForUser: true,
      unreadAdminCount: 1,
      unreadUserCount: 1,
      messages: [
        {
          id: "smsg_1",
          chatId: "chat_usr_student_direct_01",
          senderId: eligibleStudent.id,
          senderName: eligibleStudent.name,
          senderEmail: eligibleStudent.email,
          senderRole: "USER",
          body: "My mock exam timer froze!",
          createdAt: "2026-12-01T10:01:00.000Z",
        },
        {
          id: "smsg_2",
          chatId: "chat_usr_student_direct_01",
          senderId: daniAdmin.id,
          senderName: daniAdmin.name,
          senderEmail: daniAdmin.email,
          senderRole: "ADMIN",
          body: "We are checking your session now!",
          createdAt: "2026-12-01T10:05:00.000Z",
        },
      ],
    },
    // Fallback unread thread with no notification item
    {
      id: "chat_usr_fallback_02",
      userId: "usr_fallback_02",
      userName: "Fallback Pilot",
      userEmail: "fallback@rotorcraft.test",
      userRole: "STUDENT",
      status: "OPEN",
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:06:00.000Z",
      lastMessageAt: "2026-12-01T10:06:00.000Z",
      lastMessagePreview: "Fallback urgent message",
      lastMessageBy: "USER",
      unreadForAdmin: true,
      unreadForUser: false,
      unreadAdminCount: 1,
      unreadUserCount: 0,
      messages: [
        {
          id: "smsg_fb_1",
          chatId: "chat_usr_fallback_02",
          senderId: "usr_fallback_02",
          senderName: "Fallback Pilot",
          senderEmail: "fallback@rotorcraft.test",
          senderRole: "USER",
          body: "Fallback urgent message",
          createdAt: "2026-12-01T10:06:00.000Z",
        },
      ],
    },
  ],
  issues: [],
  notifications: [
    {
      id: "snotif_user_msg_1",
      type: "NEW_USER_MESSAGE",
      title: "New Live Support Message from Direct Student Pilot",
      message: "My mock exam timer froze!",
      createdAt: "2026-12-01T10:01:00.000Z",
      targetRole: "CHAT_ADMINS",
      chatId: "chat_usr_student_direct_01",
      readByIds: [],
    },
    {
      id: "snotif_admin_reply_1",
      type: "ADMIN_REPLY",
      title: "Customer Support Replied",
      message: "We are checking your session now!",
      createdAt: "2026-12-01T10:05:00.000Z",
      targetRole: "SPECIFIC_USER",
      targetUserId: eligibleStudent.id,
      targetEmail: eligibleStudent.email,
      chatId: "chat_usr_student_direct_01",
      readByIds: [],
    },
    {
      id: "snotif_ping_1",
      type: "ADMIN_PING",
      title: "Support Ping from Dani Abel",
      message: "Please follow up on this pilot's pass.",
      createdAt: "2026-12-01T10:07:00.000Z",
      targetRole: "SPECIFIC_ADMIN",
      targetUserId: supportAdmin2.id,
      targetEmail: supportAdmin2.email,
      chatId: "chat_usr_student_direct_01",
      readByIds: [],
    },
    {
      id: "snotif_dani_issue_1",
      type: "SYSTEM_ISSUE_CREATED",
      title: "New System Issue (ISS-00101): Timer Bug",
      message: "Mock exam timer froze.",
      createdAt: "2026-12-01T10:08:00.000Z",
      targetRole: "DANI_ONLY",
      targetUserId: daniAdmin.id,
      targetEmail: daniAdmin.email,
      issueId: "ISS-00101",
      readByIds: [],
    },
    {
      id: "snotif_already_read",
      type: "NEW_USER_MESSAGE",
      title: "Old read message",
      message: "Already read",
      createdAt: "2026-12-01T09:00:00.000Z",
      targetRole: "CHAT_ADMINS",
      chatId: "chat_usr_student_direct_01",
      readByIds: [daniAdmin.id, supportAdmin2.id],
    },
  ],
};

// 4. Verify alert extraction per role
const daniAlerts = extractIncomingMessageAlerts(sampleState, daniAdmin);
assert.equal(daniAlerts.length, 3, "Dani should see NEW_USER_MESSAGE + SYSTEM_ISSUE_CREATED + fallback thread alert");
assert.ok(daniAlerts.some((a) => a.id === "snotif_dani_issue_1" && a.soundVariant === "URGENT" && a.targetUrl === "/admin/support-chat?tab=issues"));
assert.ok(daniAlerts.some((a) => a.id === "snotif_user_msg_1" && a.soundVariant === "MESSAGE" && a.openWidget === false));
assert.ok(daniAlerts.some((a) => a.id.startsWith("thread_admin_chat_usr_fallback_02_")));
assert.ok(!daniAlerts.some((a) => a.id === "snotif_already_read"), "Read notifications must not trigger alerts");

const admin2Alerts = extractIncomingMessageAlerts(sampleState, supportAdmin2);
assert.equal(admin2Alerts.length, 3, "Support Admin 2 should see NEW_USER_MESSAGE + ADMIN_PING + fallback thread");
assert.ok(admin2Alerts.some((a) => a.id === "snotif_ping_1" && a.soundVariant === "PING" && a.accent === "purple"));
assert.ok(!admin2Alerts.some((a) => a.id === "snotif_dani_issue_1"), "Non-Dani admin must NEVER receive DANI_ONLY alerts");

const studentAlerts = extractIncomingMessageAlerts(sampleState, eligibleStudent);
assert.equal(studentAlerts.length, 1, "Eligible student should see Customer Support reply alert");
assert.equal(studentAlerts[0].id, "snotif_admin_reply_1");
assert.equal(studentAlerts[0].openWidget, true);
assert.equal(studentAlerts[0].soundVariant, "MESSAGE");

const blockedAlerts = extractIncomingMessageAlerts(sampleState, atoStudentBlocked);
assert.equal(blockedAlerts.length, 0, "ATO-created student without Live Chat permission must receive 0 chat alerts");

// Verify ticket creation & resolution notifications reach ANY associated user (even ATO-created users without chat widget!)
const ticketState = {
  ...sampleState,
  notifications: [
    ...sampleState.notifications,
    {
      id: "snotif_user_ticket_created_1",
      type: "USER_TICKET_CREATED",
      title: "Support Ticket Created (ISS-00105): Timer Bug",
      message: "Our support team logged ticket ISS-00105 for your issue.",
      createdAt: "2026-12-01T10:10:00.000Z",
      targetRole: "SPECIFIC_USER",
      targetUserId: eligibleStudent.id,
      targetEmail: eligibleStudent.email,
      chatId: "chat_usr_student_direct_01",
      issueId: "ISS-00105",
      readByIds: [],
    },
    {
      id: "snotif_user_ticket_resolved_ato",
      type: "USER_TICKET_RESOLVED",
      title: "Support Ticket Resolved (ISS-00106): Login Sync",
      message: "Your support ticket ISS-00106 has been resolved.",
      createdAt: "2026-12-01T10:12:00.000Z",
      targetRole: "SPECIFIC_USER",
      targetUserId: atoStudentBlocked.id,
      targetEmail: atoStudentBlocked.email,
      issueId: "ISS-00106",
      readByIds: [],
    },
  ],
};
const studentTicketAlerts = extractIncomingMessageAlerts(ticketState, eligibleStudent);
assert.ok(
  studentTicketAlerts.some(
    (a) =>
      a.id === "snotif_user_ticket_created_1" &&
      a.accent === "amber" &&
      a.badgeLabel === "SUPPORT TICKET CREATED" &&
      a.openWidget === true
  ),
  "Widget-enabled user must receive USER_TICKET_CREATED alert"
);
const atoTicketAlerts = extractIncomingMessageAlerts(ticketState, atoStudentBlocked);
assert.equal(atoTicketAlerts.length, 1, "ATO-created user MUST still receive their own USER_TICKET_RESOLVED notification");
assert.equal(atoTicketAlerts[0].accent, "emerald");
assert.equal(atoTicketAlerts[0].badgeLabel, "SUPPORT TICKET RESOLVED");
assert.equal(atoTicketAlerts[0].openWidget, false);
console.log("[PASS] Step 3: Alert extraction verified across Dani, Support Admin, Student, fallback thread, blocked ATO student, and user ticket notifications");

// 5. Verify Web Audio chime + vibration + mute toggle
const played = MessageNotificationEngine.playAlertSound("MESSAGE");
assert.equal(played, true, "playAlertSound should play immediately when AudioContext is running");
assert.ok(oscStarts >= 6, `Expected multi-harmonic chime oscillators, got ${oscStarts}`);
assert.equal(vibrateCalls.length, 1, "playAlertSound should vibrate on mobile devices");

const oscBeforeMute = oscStarts;
MessageNotificationEngine.setSoundEnabled(false);
const playedMuted = MessageNotificationEngine.playAlertSound("MESSAGE");
assert.equal(playedMuted, false, "Muted sound should not play unless forced");
assert.equal(oscStarts, oscBeforeMute, "No oscillators should run while muted");
MessageNotificationEngine.setSoundEnabled(true);
console.log("[PASS] Step 4: Web Audio chime synthesizer, vibration, and mute preference verified");

// 6. Verify OS / Device Notification via Service Worker AND fallback to direct Notification
const swSent = await MessageNotificationEngine.showDeviceNotification(studentAlerts[0]);
assert.equal(swSent, true, "ServiceWorker showNotification should succeed");
assert.equal(swShowNotificationCalls.length, 1);
assert.equal(swShowNotificationCalls[0].options.icon, "/notification-icon.png");
assert.equal(swShowNotificationCalls[0].options.requireInteraction, true);
assert.equal(swShowNotificationCalls[0].options.silent, false);
assert.equal(swShowNotificationCalls[0].options.renotify, true);
assert.equal(swShowNotificationCalls[0].options.data.openWidget, true);

swEnabled = false;
const directSent = await MessageNotificationEngine.showDeviceNotification(daniAlerts[0]);
assert.equal(directSent, true, "Direct window.Notification fallback should succeed when SW unavailable");
assert.equal(directNotificationCalls.length, 1);
assert.equal(directNotificationCalls[0].options.requireInteraction, true);
assert.equal(directNotificationCalls[0].options.silent, false);
console.log("[PASS] Step 5: Native OS device notification delivery (SW + direct fallback) verified");

// 7. Verify deduplication & active-viewing detection
MessageNotificationEngine.markAlertedIds(daniAdmin.id, ["snotif_user_msg_1"]);
assert.equal(MessageNotificationEngine.getAlertedIds(daniAdmin.id).has("snotif_user_msg_1"), true);

MessageNotificationEngine.setActiveChatContext({ isWidgetOpen: true, activeAdminChatId: "chat_usr_student_direct_01" });
assert.equal(MessageNotificationEngine.isUserActivelyViewingAlert(studentAlerts[0]), true, "Focused + widget open => actively viewing");
documentMock.visibilityState = "hidden";
assert.equal(MessageNotificationEngine.isUserActivelyViewingAlert(studentAlerts[0]), false, "Background tab => NOT actively viewing, MUST show OS notification & popup!");
documentMock.visibilityState = "visible";
MessageNotificationEngine.setActiveChatContext({ isWidgetOpen: false, activeAdminChatId: null });
assert.equal(MessageNotificationEngine.isUserActivelyViewingAlert(studentAlerts[0]), false, "Widget closed => NOT actively viewing");
console.log("[PASS] Step 6: Deduplication and foreground/background focus detection verified");

console.log("\nALL MESSAGE NOTIFICATION VERIFICATION CHECKS PASSED!");
