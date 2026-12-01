export type DataSourceMode = "auto" | "sample";

export interface DashboardPreferences {
  dataMode: DataSourceMode;
  defaultZcode: string;
  autoRefreshSec: 0 | 60 | 300 | 600;
}

export const DEFAULT_PREFS: DashboardPreferences = {
  dataMode: "auto",
  defaultZcode: "all",
  autoRefreshSec: 0,
};

const PREFS_KEY = "ev_dashboard_admin_prefs_v1";
const ADMIN_PIN_KEY = "ev_dashboard_admin_pin_v1";
const ADMIN_UNLOCKED_SESSION_KEY = "ev_dashboard_admin_unlocked_v1";

export function loadDashboardPrefs(): DashboardPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<DashboardPreferences>;
    return {
      dataMode: parsed.dataMode === "sample" ? "sample" : "auto",
      defaultZcode: typeof parsed.defaultZcode === "string" ? parsed.defaultZcode : "all",
      autoRefreshSec:
        parsed.autoRefreshSec === 60 ||
        parsed.autoRefreshSec === 300 ||
        parsed.autoRefreshSec === 600
          ? parsed.autoRefreshSec
          : 0,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveDashboardPrefs(prefs: DashboardPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedAdminPin(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(ADMIN_PIN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setSavedAdminPin(pin: string): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = pin.trim();
    if (!trimmed) {
      window.localStorage.removeItem(ADMIN_PIN_KEY);
      window.sessionStorage.removeItem(ADMIN_UNLOCKED_SESSION_KEY);
    } else {
      window.localStorage.setItem(ADMIN_PIN_KEY, trimmed);
      window.sessionStorage.setItem(ADMIN_UNLOCKED_SESSION_KEY, "1");
    }
  } catch {
    // Ignore storage errors
  }
}

export function isAdminSessionUnlocked(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem(ADMIN_UNLOCKED_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function setAdminSessionUnlocked(unlocked: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (unlocked) {
      window.sessionStorage.setItem(ADMIN_UNLOCKED_SESSION_KEY, "1");
    } else {
      window.sessionStorage.removeItem(ADMIN_UNLOCKED_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
