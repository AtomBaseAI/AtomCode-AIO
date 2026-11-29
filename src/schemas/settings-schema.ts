import * as z from "zod";

/** Admin profile update (own account only — id is filled by the action). */
export const AdminProfileSchema = z.object({
  id: z.string().min(1),
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name is too long"),
  email: z.string().email("Enter a valid email"),
});

/** Whitelisted platform-setting keys with their boolean value. */
export const PlatformSettingSchema = z.object({
  key: z.enum([
    "platform.maintenance",
    "platform.allowStudentRegister",
    "platform.allowStaffRegister",
  ]),
  value: z.boolean(),
});

/**
 * ATOM AI Assistant settings (super-admin System tab).
 * All fields optional — only the provided ones are written.
 * - enabled: master switch; omit to leave unchanged.
 * - apiKey:  DB key override; empty string CLEARS the stored key
 *            (env OPENAI_API_KEY fallback applies again).
 * - model:   model override; empty string CLEARS the stored model
 *            (env OPENAI_MODEL → "gpt-4o-mini" fallback applies).
 */
export const AiAssistantSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  apiKey: z.string().trim().max(300, "API key is too long").optional(),
  model: z.string().trim().max(100, "Model name is too long").optional(),
});

/** Whitelisted student access-channel keys with their boolean value. */
export const UserAccessSettingSchema = z.object({
  key: z.enum(["access.userWebApi", "access.userDesktopApi"]),
  value: z.boolean(),
});

/** http(s) URL, "#" (anchor/no-op) or empty (reset to default). */
const httpUrl = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || v === "#" || /^https?:\/\/\S+$/.test(v), {
      message: `Enter a valid ${label} (https://…)`,
    });

/** Client-details (branding) form — empty strings mean "reset to default". */
export const BrandingSettingsSchema = z.object({
  clientName: z
    .string()
    .trim()
    .min(2, "Client name must be at least 2 characters")
    .max(60, "Client name is too long"),
  clientBanner: httpUrl("banner URL"),
  vendorName: z
    .string()
    .trim()
    .min(2, "Vendor name must be at least 2 characters")
    .max(60, "Vendor name is too long"),
  vendorLogo: httpUrl("logo URL"),
  poweredbyStatus: z.boolean(),
  poweredbyName: z.string().trim().max(60, "Name is too long"),
  poweredbyUrl: httpUrl("URL"),
});

export type AdminProfileValues = z.infer<typeof AdminProfileSchema>;
export type PlatformSettingValues = z.infer<typeof PlatformSettingSchema>;
export type BrandingSettingsValues = z.infer<typeof BrandingSettingsSchema>;
