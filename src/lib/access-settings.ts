// AtomCode — user (student) access-channel settings (DB-backed KV store).
//
// The super admin controls HOW students can reach the platform from the
// settings Security tab:
//   - access.userWebApi     → the browser/web app channel (/student/*).
//   - access.userDesktopApi → the Electron desktop app channel
//                             (/api/desktop/*, Bearer-token auth).
//
// Semantics (each toggle is independent):
//   web ON  + desktop ON  → students choose either channel (default).
//   web OFF + desktop ON  → students can ONLY use the desktop app.
//   web ON  + desktop OFF → students can ONLY use the web app.
//   both OFF              → students are locked out entirely (admins,
//                           staff and the super admin are never affected).
//
// A missing row falls back to enabled, so fresh databases work as-is.

import { db } from "@/lib/db";
import { createServerTtlCache } from "@/lib/ui-cache";

export const ACCESS_SETTING_KEYS = {
  webApi: "access.userWebApi",
  desktopApi: "access.userDesktopApi",
} as const;

export type UserAccessSettings = {
  /** Students may use the browser/web app (/student/* + web sign-in). */
  webApi: boolean;
  /** Students may use the desktop app (/api/desktop/* Bearer API). */
  desktopApi: boolean;
};

const DEFAULTS: UserAccessSettings = {
  webApi: true,
  desktopApi: true,
};

const toBool = (v: string | undefined | null) => v === "true";

/**
 * Hot-path TTL cache (30s) — these flags are consulted on every student
 * sign-in, every student page render and every desktop API call, but are
 * edited rarely. Failed queries are not cached: a transient DB hiccup
 * falls through to the defaults below instead of being pinned.
 */
const accessCache = createServerTtlCache<UserAccessSettings>(async () => {
  const rows = await db.setting.findMany({
    where: { key: { in: Object.values(ACCESS_SETTING_KEYS) } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    webApi: toBool(map.get(ACCESS_SETTING_KEYS.webApi) ?? "true"),
    desktopApi: toBool(map.get(ACCESS_SETTING_KEYS.desktopApi) ?? "true"),
  };
});

/** Drop the cached access settings entry (exported for the settings action). */
export function invalidateUserAccessSettingsCache() {
  accessCache.invalidate();
}

/** Read the student access-channel settings (fault-tolerant → defaults). */
export async function getUserAccessSettings(): Promise<UserAccessSettings> {
  try {
    return await accessCache.get();
  } catch {
    return DEFAULTS;
  }
}

/** Upsert a single access setting key. Returns the row. */
export async function setUserAccessSetting(key: string, value: string) {
  const row = await db.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  // Writes must be visible on the very next read — drop the cache entry.
  accessCache.invalidate();
  return row;
}
