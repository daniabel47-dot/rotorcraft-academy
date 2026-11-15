export class SidebarManager {
  private static readonly STORAGE_KEY = "rotorcraft_sidebar_collapsed";
  private static mobileOpen: boolean = false;

  private static isBrowser(): boolean {
    return typeof window !== "undefined" && typeof localStorage !== "undefined";
  }

  public static isCollapsed(): boolean {
    if (!this.isBrowser()) return false;
    try {
      return localStorage.getItem(this.STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  }

  public static setCollapsed(collapsed: boolean): void {
    if (!this.isBrowser()) return;
    try {
      localStorage.setItem(this.STORAGE_KEY, collapsed ? "true" : "false");
      window.dispatchEvent(
        new CustomEvent("rotorcraft_sidebar_toggled", {
          detail: { collapsed },
        })
      );
    } catch (err) {
      console.error("Failed to persist sidebar collapse state:", err);
    }
  }

  public static toggle(): boolean {
    const next = !this.isCollapsed();
    this.setCollapsed(next);
    return next;
  }

  public static isMobileOpen(): boolean {
    return this.mobileOpen;
  }

  public static setMobileOpen(open: boolean): void {
    this.mobileOpen = open;
    if (this.isBrowser()) {
      window.dispatchEvent(
        new CustomEvent("rotorcraft_sidebar_mobile_toggled", {
          detail: { open },
        })
      );
    }
  }

  public static toggleMobile(): boolean {
    const next = !this.mobileOpen;
    this.setMobileOpen(next);
    return next;
  }
}
