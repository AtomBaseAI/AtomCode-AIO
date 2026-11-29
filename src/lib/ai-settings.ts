// AtomCode — ATOM AI Assistant settings (DB-backed key-value store).
//
// Admin-editable from the settings System tab:
//   - ai.assistantEnabled  → master on/off switch. When OFF the tutor is
//     hidden from students AND every AI server action/API refuses to run.
//   - ai.apiKey            → OpenAI key override (DB) — wins over the
//     OPENAI_API_KEY env var; empty/missing → env fallback.
//   - ai.model             → model override (DB) — wins over OPENAI_MODEL;
//     empty/missing → env fallback → "gpt-4o-mini".
//
// A missing row falls back to its default, so fresh databases work as-is.
// The raw API key NEVER leaves the server: client-facing reads expose only
// `hasApiKey` (boolean), never the value itself.

import { db } from "@/lib/db";
import { createServerTtlCache } from "@/lib/ui-cache";

export const AI_SETTING_KEYS = {
  enabled: "ai.assistantEnabled",
  apiKey: "ai.apiKey",
  model: "ai.model",
} as const;

export type AiSettings = {
  /** "false" → assistant hidden from students + server-side blocked. */
  enabled: boolean;
  /** True when a DB-stored API key exists (value is never exposed). */
  hasApiKey: boolean;
  /** DB model override, or null when the env/default should be used. */
  model: string | null;
};

const DEFAULTS: AiSettings = {
  enabled: true,
  hasApiKey: false,
  model: null,
};

const toBool = (v: string | undefined | null) => v === "true";

/**
 * Hot-path TTL cache (30s) — AI settings are read on every student code
 * page render (to decide whether the tutor UI renders) but edited rarely.
 * Failed queries are not cached: a transient DB hiccup falls through to
 * the defaults below instead of being pinned.
 */
const aiCache = createServerTtlCache<AiSettings>(async () => {
  const rows = await db.setting.findMany({
    where: { key: { in: Object.values(AI_SETTING_KEYS) } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    enabled: toBool(map.get(AI_SETTING_KEYS.enabled) ?? "true"),
    hasApiKey: Boolean(map.get(AI_SETTING_KEYS.apiKey)),
    model: map.get(AI_SETTING_KEYS.model) || null,
  };
});

/** Drop the cached AI settings entry (exported for the settings action). */
export function invalidateAiSettingsCache() {
  aiCache.invalidate();
}

/** Read AI assistant settings in one query (fault-tolerant → defaults). */
export async function getAiSettings(): Promise<AiSettings> {
  try {
    return await aiCache.get();
  } catch {
    return DEFAULTS;
  }
}

/**
 * Server-side resolved OpenAI credential for the AI tutor: the DB override
 * wins when present, otherwise the env vars apply. Called per AI request
 * (not cached) so a key rotation in settings applies to the very next
 * request — the tutor is quota-throttled, so the extra query is negligible.
 */
export async function resolveAiCredential(): Promise<{
  apiKey: string | null;
  model: string;
}> {
  let apiKey = process.env.OPENAI_API_KEY || null;
  let model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  try {
    const rows = await db.setting.findMany({
      where: {
        key: { in: [AI_SETTING_KEYS.apiKey, AI_SETTING_KEYS.model] },
      },
    });
    for (const row of rows) {
      if (row.key === AI_SETTING_KEYS.apiKey && row.value) {
        apiKey = row.value;
      }
      if (row.key === AI_SETTING_KEYS.model && row.value) {
        model = row.value;
      }
    }
  } catch {
    // DB unreachable → env fallback only.
  }
  return { apiKey, model };
}

/** Upsert a single AI setting key. Returns the row. */
export async function setAiSetting(key: string, value: string) {
  const row = await db.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  // Writes must be visible on the very next read — drop the cache entry.
  aiCache.invalidate();
  return row;
}

/** Remove a single AI setting key (used to clear the key/model override). */
export async function deleteAiSetting(key: string) {
  const res = await db.setting.deleteMany({ where: { key } });
  aiCache.invalidate();
  return res;
}
