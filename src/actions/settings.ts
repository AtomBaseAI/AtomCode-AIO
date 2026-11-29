"use server";

// AtomCode — admin settings actions. Every mutation is admin-guarded;
// profile updates are additionally scoped to the caller's own Admin row.

import * as z from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireSuperAdmin } from "@/lib/action-guards";
import {
  AI_SETTING_KEYS,
  deleteAiSetting,
  invalidateAiSettingsCache,
  setAiSetting,
} from "@/lib/ai-settings";
import { setUserAccessSetting } from "@/lib/access-settings";
import {
  deleteRegistrationCode,
  generateAccessCode,
  getRegistrationCode,
  setPlatformSetting,
  setRegistrationCode,
  type RegisterRole,
} from "@/lib/platform-settings";
import {
  resetBrandingRows,
  setBrandingSettings,
} from "@/lib/branding-settings";
import { unstable_update } from "@/auth";
import {
  AdminProfileSchema,
  AiAssistantSettingsSchema,
  BrandingSettingsSchema,
  PlatformSettingSchema,
  UserAccessSettingSchema,
} from "@/schemas/settings-schema";

/** Update the signed-in admin's own name/email (email must stay unique). */
export const updateAdminProfile = async (
  values: z.infer<typeof AdminProfileSchema>
) => {
  const session = await requireAdmin();
  if (!session) return { error: "Unauthorized" };

  const validated = AdminProfileSchema.safeParse(values);
  if (!validated.success) return { error: "Invalid details" };

  const { id, name, email } = validated.data;
  // Profile edits are restricted to the caller's own account.
  if (id !== session.user.id) return { error: "Unauthorized" };

  const normalizedEmail = email.toLowerCase().trim();
  try {
    // The super admin's profile lives in the SuperAdmin table — same
    // self-service contract, own row.
    const role = (session.user as { role?: string }).role;

    const clash =
      role === "superadmin"
        ? await db.superAdmin.findFirst({
            where: { email: normalizedEmail, NOT: { id } },
          })
        : await db.admin.findFirst({
            where: { email: normalizedEmail, NOT: { id } },
          });
    if (clash) return { error: "Email already in use by another admin" };

    if (role === "superadmin") {
      await db.superAdmin.update({
        where: { id },
        data: { name: name.trim(), email: normalizedEmail },
      });
    } else {
      await db.admin.update({
        where: { id },
        data: { name: name.trim(), email: normalizedEmail },
      });
    }
    // Re-sign the JWT with the fresh profile so every server component
    // reading auth() (topbar, this page) shows the new values immediately.
    await unstable_update({ user: { name: name.trim(), email: normalizedEmail } });
    return { success: "Profile updated!" };
  } catch {
    return { error: "Something went wrong!" };
  }
};

/** Toggle a whitelisted platform setting (maintenance, registrations). */
export const updatePlatformSetting = async (
  values: z.infer<typeof PlatformSettingSchema>
) => {
  const session = await requireAdmin();
  if (!session) return { error: "Unauthorized" };

  const validated = PlatformSettingSchema.safeParse(values);
  if (!validated.success) return { error: "Invalid setting" };

  const { key, value } = validated.data;

  // Registration switches are gated by an access code: disabling deletes the
  // code (already-registered users are untouched); enabling AUTO-GENERATES a
  // code when none is active — previously this returned an error, which the
  // optimistic Switch snapped back from, reading as a "glitchy" toggle.
  let generatedCode: string | null = null;
  if (
    value &&
    (key === "platform.allowStudentRegister" || key === "platform.allowStaffRegister")
  ) {
    const role: RegisterRole =
      key === "platform.allowStudentRegister" ? "student" : "staff";
    const code = await getRegistrationCode(role);
    if (!code) {
      // Codes double as role identifiers on the register page, so a code must
      // never be active for both roles — regenerate until it is unique.
      let next = generateAccessCode();
      for (let i = 0; i < 5; i++) {
        const other = await getRegistrationCode(
          role === "student" ? "staff" : "student"
        );
        if (next !== other) break;
        next = generateAccessCode();
      }
      await setRegistrationCode(role, next);
      generatedCode = next;
    }
  }

  try {
    await setPlatformSetting(key, String(value));
    if (
      !value &&
      (key === "platform.allowStudentRegister" || key === "platform.allowStaffRegister")
    ) {
      // Registration closed → invalidate the access code immediately.
      await deleteRegistrationCode(
        key === "platform.allowStudentRegister" ? "student" : "staff"
      );
    }
    // The login/register pages render from these settings — keep their caches
    // fresh so a toggle is never served stale (prod builds bake them).
    // The settings page itself is revalidated too, otherwise the client router
    // cache serves the pre-toggle values when the admin navigates back and
    // the Switch appears to "glitch back" to its old state.
    revalidatePath("/login");
    revalidatePath("/register");
    revalidatePath("/admin/settings");
    revalidatePath("/superadmin/settings");
    return { success: "Setting saved!", ...(generatedCode ? { code: generatedCode } : {}) };
  } catch {
    return { error: "Something went wrong!" };
  }
};

/** Generate (or regenerate) the registration access code for a role. */
export const generateRegistrationCode = async (role: RegisterRole) => {
  const session = await requireAdmin();
  if (!session) return { error: "Unauthorized" } as { error: string };

  if (role !== "student" && role !== "staff") {
    return { error: "Invalid role" } as { error: string };
  }

  try {
    // Codes double as role identifiers on the register page, so a code must
    // never be active for both roles — regenerate until it is unique.
    let code = generateAccessCode();
    for (let i = 0; i < 5; i++) {
      const other = await getRegistrationCode(
        role === "student" ? "staff" : "student"
      );
      if (code !== other) break;
      code = generateAccessCode();
    }
    await setRegistrationCode(role, code);
    return { success: "Access code generated!", code };
  } catch {
    return { error: "Something went wrong!" } as { error: string };
  }
};

/** Update client details (branding) shown on the login/register pages. */
export const updateBrandingSettings = async (
  values: z.infer<typeof BrandingSettingsSchema>
) => {
  const session = await requireAdmin();
  if (!session) return { error: "Unauthorized" };

  const validated = BrandingSettingsSchema.safeParse(values);
  if (!validated.success) return { error: "Invalid details" };

  try {
    await setBrandingSettings({
      clientName: validated.data.clientName,
      clientBanner: validated.data.clientBanner,
      vendorName: validated.data.vendorName,
      vendorLogo: validated.data.vendorLogo,
      poweredbyStatus: validated.data.poweredbyStatus,
      poweredbyName: validated.data.poweredbyName,
      poweredbyUrl: validated.data.poweredbyUrl,
    });
    revalidatePath("/admin/settings");
    revalidatePath("/superadmin/settings");
    return { success: "Client details saved!" };
  } catch {
    return { error: "Something went wrong!" };
  }
};

/** Clear every client-details override → back to the env defaults. */
export const resetBrandingSettings = async () => {
  const session = await requireAdmin();
  if (!session) return { error: "Unauthorized" };

  try {
    await resetBrandingRows();
    revalidatePath("/admin/settings");
    revalidatePath("/superadmin/settings");
    return { success: "Client details reset to defaults!" };
  } catch {
    return { error: "Something went wrong!" };
  }
};

/**
 * Update ATOM AI Assistant settings (super-admin only — the System tab).
 * Only the provided fields are written:
 * - enabled → master switch, applies to the very next student request
 *   (UI hidden + server actions/API refuse).
 * - apiKey  → empty string CLEARS the stored key (env fallback applies);
 *             a non-empty value replaces it. The raw key never round-trips
 *             back to the client.
 * - model   → empty string CLEARS the stored model override.
 */
export const updateAiAssistantSettings = async (
  values: z.infer<typeof AiAssistantSettingsSchema>
) => {
  const session = await requireSuperAdmin();
  if (!session) return { error: "Unauthorized" };

  const validated = AiAssistantSettingsSchema.safeParse(values);
  if (!validated.success) return { error: "Invalid settings" };

  const { enabled, apiKey, model } = validated.data;

  try {
    if (typeof enabled === "boolean") {
      await setAiSetting(AI_SETTING_KEYS.enabled, String(enabled));
    }
    if (apiKey !== undefined) {
      if (apiKey === "") {
        await deleteAiSetting(AI_SETTING_KEYS.apiKey);
      } else {
        await setAiSetting(AI_SETTING_KEYS.apiKey, apiKey);
      }
    }
    if (model !== undefined) {
      if (model === "") {
        await deleteAiSetting(AI_SETTING_KEYS.model);
      } else {
        await setAiSetting(AI_SETTING_KEYS.model, model);
      }
    }
    // Cache is already invalidated per write — keep it explicit for safety.
    invalidateAiSettingsCache();
    revalidatePath("/superadmin/settings");
    revalidatePath("/admin/settings");
    return { success: "AI assistant settings saved!" };
  } catch {
    return { error: "Something went wrong!" };
  }
};

/**
 * Toggle a student access channel (super-admin only — Security tab):
 * - access.userWebApi     → the browser/web app channel for students.
 * - access.userDesktopApi → the desktop app (Bearer /api/desktop/*) channel.
 * When one channel is off, students can only reach the platform through
 * the other; both off locks students out entirely (admins/staff unaffected).
 */
export const updateUserAccessSetting = async (
  values: z.infer<typeof UserAccessSettingSchema>
) => {
  const session = await requireSuperAdmin();
  if (!session) return { error: "Unauthorized" };

  const validated = UserAccessSettingSchema.safeParse(values);
  if (!validated.success) return { error: "Invalid setting" };

  const { key, value } = validated.data;

  try {
    await setUserAccessSetting(key, String(value));
    // The flags are read on student sign-in, student pages and desktop API
    // calls — keep the sign-in surface fresh so a toggle applies instantly.
    // Also revalidate the settings pages so the switch never snaps back to
    // a stale value on client-side navigation.
    revalidatePath("/login");
    revalidatePath("/student");
    revalidatePath("/admin/settings");
    revalidatePath("/superadmin/settings");
    return { success: "Setting saved!" };
  } catch {
    return { error: "Something went wrong!" };
  }
};
