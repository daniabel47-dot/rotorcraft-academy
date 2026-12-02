import { UserRole } from "@/types";

export interface ContentSecuritySubject {
  id?: string;
  email?: string;
  name?: string;
  role?: UserRole;
}

export interface KeyEventLike {
  key?: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

const OFFICIAL_PRINT_CLASS = "rotorcraft-official-print";

declare global {
  interface Window {
    __rotorcraftOfficialPrintActive?: boolean;
  }
}

/**
 * Determines whether anti-copy and anti-screenshot protections must be active.
 * - Super Admins (role === "ADMIN") are exempt.
 * - Students (STUDENT) and ATO Managers (ATO_MANAGER) are protected on EVERY page.
 * - Any /student or /ato route is fail-closed protected unless explicitly ADMIN.
 */
export function shouldProtectContent(
  user: ContentSecuritySubject | null | undefined,
  pathname: string = ""
): boolean {
  if (user?.role === "ADMIN") {
    return false;
  }
  if (user?.role === "STUDENT" || user?.role === "ATO_MANAGER") {
    return true;
  }
  const normalizedPath = String(pathname || "").toLowerCase();
  if (normalizedPath.startsWith("/student") || normalizedPath.startsWith("/ato")) {
    return true;
  }
  return false;
}

/**
 * Detects OS / browser screenshot & screen-snipping keyboard shortcuts.
 */
export function isScreenshotShortcut(e: KeyEventLike): boolean {
  const key = String(e.key || "").toLowerCase();
  const code = String(e.code || "").toLowerCase();
  const meta = Boolean(e.metaKey);
  const ctrl = Boolean(e.ctrlKey);
  const shift = Boolean(e.shiftKey);

  // PrintScreen key (Windows / Linux / ChromeOS)
  if (key === "printscreen" || code === "printscreen") {
    return true;
  }

  // macOS Screenshot shortcuts: Cmd + Shift + 3 / 4 / 5 / 6
  if (meta && shift && ["3", "4", "5", "6", "#", "$", "%", "^"].includes(key)) {
    return true;
  }
  if (meta && shift && ["digit3", "digit4", "digit5", "digit6"].includes(code)) {
    return true;
  }

  // Windows Snipping Tool: Win (Meta) + Shift + S
  if (meta && shift && (key === "s" || code === "keys")) {
    return true;
  }

  // ChromeOS / Browser screenshot shortcuts: Ctrl + Shift + S (Edge/Firefox Web Capture)
  if (ctrl && shift && (key === "s" || code === "keys")) {
    return true;
  }

  return false;
}

/**
 * Detects copy / cut / save / print / view-source / select-all keyboard shortcuts.
 */
export function isBlockedCopyOrExportShortcut(
  e: KeyEventLike,
  isEditableTarget: boolean
): "COPY" | "PRINT" | "SAVE" | "SOURCE" | "SELECT_ALL" | null {
  const key = String(e.key || "").toLowerCase();
  const primary = Boolean(e.ctrlKey || e.metaKey);
  if (!primary) return null;

  // Always block Copy & Cut (dedicated Copy buttons use navigator.clipboard.writeText directly)
  if (key === "c" || key === "x") {
    return "COPY";
  }

  // Always block Print (Ctrl/Cmd + P) — official SACAA reports use dedicated Print buttons
  if (key === "p") {
    return "PRINT";
  }

  // Always block Save Page (Ctrl/Cmd + S)
  if (key === "s" && !e.shiftKey) {
    return "SAVE";
  }

  // Always block View Source (Ctrl/Cmd + U)
  if (key === "u") {
    return "SOURCE";
  }

  // Block Select All outside editable inputs/textareas
  if (key === "a" && !isEditableTarget) {
    return "SELECT_ALL";
  }

  return null;
}

/**
 * Detects DevTools shortcuts that could be used to inspect/copy protected exam text.
 */
export function isBlockedDevToolsShortcut(e: KeyEventLike): boolean {
  const key = String(e.key || "").toLowerCase();
  if (key === "f12") return true;
  const primary = Boolean(e.ctrlKey || e.metaKey);
  if (primary && e.shiftKey && ["i", "j", "c"].includes(key)) {
    return true;
  }
  // macOS Option + Cmd + I/J/C
  if (e.metaKey && e.altKey && ["i", "j", "c"].includes(key)) {
    return true;
  }
  return false;
}

/**
 * Triggers window.print() for officially authorized SACAA report exports
 * while temporarily exempting the print dialog from the anti-print/blur shield.
 */
export function triggerOfficialPrint(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const html = document.documentElement;
  window.__rotorcraftOfficialPrintActive = true;
  html.classList.add(OFFICIAL_PRINT_CLASS);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    html.classList.remove(OFFICIAL_PRINT_CLASS);
    window.__rotorcraftOfficialPrintActive = false;
    window.removeEventListener("afterprint", cleanup);
  };

  window.addEventListener("afterprint", cleanup);
  // Safety fallback in case afterprint does not fire on some browsers
  setTimeout(cleanup, 60_000);

  try {
    window.print();
  } finally {
    // On browsers where window.print() is synchronous, clean up promptly after dialog closes
    setTimeout(cleanup, 300);
  }
}
