"use client";

// Platform toggles (maintenance mode + self-registration switches).
//
// Every toggle is guarded by a confirmation dialog: the Switch no longer
// writes immediately — flipping it opens an AlertDialog describing what the
// change does, and the write only happens after the admin confirms.
// After a confirmed save the page calls router.refresh() so the server
// component re-reads the fresh values — this is what fixes the old
// "toggle glitches back" bug: the client router cache used to keep the
// pre-toggle RSC payload, so navigating away and back re-initialized the
// component with stale data (only a full logout/login cleared it).
//
// Student/staff self-registration is additionally gated by an admin-
// generated access code: enabling requires an active code, disabling
// deletes it (accounts created with it remain untouched).

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Copy,
  KeyRound,
  LoaderIcon,
  RefreshCw,
} from "lucide-react";

import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  updatePlatformSetting,
  generateRegistrationCode,
} from "@/actions/settings";
import type { PlatformSettings, RegisterRole } from "@/lib/platform-settings";

const ROWS: {
  key: keyof PlatformSettings;
  settingKey: string;
  role?: RegisterRole;
  title: string;
  description: string;
  /** Explains the impact, shown in the confirmation dialog. */
  impact: { on: string; off: string };
}[] = [
  {
    key: "maintenanceMode",
    settingKey: "platform.maintenance",
    title: "Maintenance mode",
    description:
      "Show a maintenance notice on the login page instead of the sign-in form. Admins can still sign in.",
    impact: {
      on: "The login page will show a maintenance notice and block student/staff sign-ins. Admins can still sign in.",
      off: "The normal sign-in form will be shown on the login page again.",
    },
  },
  {
    key: "allowStudentRegister",
    settingKey: "platform.allowStudentRegister",
    role: "student",
    title: "Student self-registration",
    description:
      "Allow new students to create their own accounts from the register page — requires an access code.",
    impact: {
      on: "Students will be able to self-register with an access code (one is generated automatically if none is active).",
      off: "Student self-registration will be blocked and the student access code will be deleted. Already-registered accounts are untouched.",
    },
  },
  {
    key: "allowStaffRegister",
    settingKey: "platform.allowStaffRegister",
    role: "staff",
    title: "Staff self-registration",
    description:
      "Allow new staff members to create their own accounts from the register page — requires an access code.",
    impact: {
      on: "Staff will be able to self-register with an access code (one is generated automatically if none is active).",
      off: "Staff self-registration will be blocked and the staff access code will be deleted. Already-registered accounts are untouched.",
    },
  },
];

export function PlatformSettings({
  initial,
  initialCodes,
}: {
  initial: PlatformSettings;
  initialCodes: { student: string | null; staff: string | null };
}) {
  const [values, setValues] = useState<PlatformSettings>(initial);
  const [codes, setCodes] = useState(initialCodes);
  const [pending, startTransition] = useTransition();
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [generatingRole, setGeneratingRole] = useState<RegisterRole | null>(null);
  // Toggle confirmation — the switch only writes after the dialog is confirmed.
  const [confirmRow, setConfirmRow] = useState<{
    row: (typeof ROWS)[number];
    next: boolean;
  } | null>(null);
  const router = useRouter();

  const applyToggle = (row: (typeof ROWS)[number], next: boolean) => {
    const prev = values[row.key];
    setValues((v) => ({ ...v, [row.key]: next }));
    setSavingKey(row.settingKey);
    startTransition(async () => {
      try {
        const res = await updatePlatformSetting({
          key: row.settingKey as "platform.maintenance",
          value: next,
        });
        if (res.error) {
          setValues((v) => ({ ...v, [row.key]: prev }));
          toast.error(res.error);
        } else {
          toast.success(`${row.title} ${next ? "enabled" : "disabled"}`);
          if (next && row.role && "code" in res && res.code) {
            // Enabling auto-generated an access code server-side — surface
            // it immediately instead of erroring + snapping the switch back.
            setCodes((c) => ({ ...c, [row.role!]: res.code! }));
            toast.success(
              `Access code ${res.code} generated — ${row.role}s register with it`
            );
          }
          if (!next && row.role) {
            // Server deleted the access code when registration closed.
            setCodes((c) => ({ ...c, [row.role!]: null }));
          }
          // Pull the fresh server values into the router cache so coming
          // back to this page never shows the pre-toggle state.
          router.refresh();
        }
      } catch {
        setValues((v) => ({ ...v, [row.key]: prev }));
        toast.error("Something went wrong!");
      } finally {
        setSavingKey(null);
      }
    });
  };

  const toggle = (row: (typeof ROWS)[number], next: boolean) => {
    // Guard every change behind the confirmation dialog.
    setConfirmRow({ row, next });
  };

  const generate = (role: RegisterRole) => {
    setGeneratingRole(role);
    startTransition(async () => {
      try {
        const res = await generateRegistrationCode(role);
        if ("error" in res && res.error) {
          toast.error(res.error);
        } else if ("code" in res && res.code) {
          setCodes((c) => ({ ...c, [role]: res.code }));
          toast.success(
            role === "student"
              ? "Student access code generated"
              : "Staff access code generated"
          );
          router.refresh();
        }
      } catch {
        toast.error("Something went wrong!");
      } finally {
        setGeneratingRole(null);
      }
    });
  };

  const copyCode = async (role: RegisterRole) => {
    const code = codes[role];
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Access code copied to clipboard");
    } catch {
      toast.error("Could not copy the code");
    }
  };

  return (
    <div className="space-y-1">
      {ROWS.map((row, i) => {
        const code = row.role ? codes[row.role] : null;
        const isEnabled = values[row.key];
        return (
          <div key={row.settingKey}>
            {i > 0 && <Separator className="my-4" />}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <Label
                  htmlFor={row.settingKey}
                  className="text-sm font-medium leading-none"
                >
                  {row.title}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {row.description}
                </p>

                {/* Access-code management (student/staff rows only) */}
                {row.role && (
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    {code ? (
                      <>
                        <span
                          className="inline-flex items-center gap-2 rounded-md border bg-muted/50 px-2.5 py-1 font-mono text-sm tracking-[0.25em] text-foreground"
                          aria-label={`${row.role} access code`}
                        >
                          <KeyRound
                            className="h-3.5 w-3.5 tracking-normal text-purple-600"
                            aria-hidden
                          />
                          {code}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          onClick={() => copyCode(row.role!)}
                        >
                          <Copy className="h-3 w-3" aria-hidden />
                          Copy
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          disabled={generatingRole === row.role}
                          onClick={() => generate(row.role!)}
                        >
                          {generatingRole === row.role ? (
                            <LoaderIcon
                              className="h-3 w-3 animate-spin"
                              aria-hidden
                            />
                          ) : (
                            <RefreshCw className="h-3 w-3" aria-hidden />
                          )}
                          Regenerate
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1.5 text-xs"
                        disabled={generatingRole === row.role}
                        onClick={() => generate(row.role!)}
                      >
                        {generatingRole === row.role ? (
                          <LoaderIcon
                            className="h-3 w-3 animate-spin"
                            aria-hidden
                          />
                        ) : (
                          <KeyRound className="h-3 w-3" aria-hidden />
                        )}
                        Generate access code
                      </Button>
                    )}
                    {row.role && isEnabled && code && (
                      <span className="text-xs text-muted-foreground">
                        {row.role === "student" ? "Students" : "Staff"} must
                        enter this code on the register page before their
                        details.
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-shrink-0 items-center gap-2 pt-1">
                {savingKey === row.settingKey && (
                  <LoaderIcon className="h-4 w-4 animate-spin text-muted-foreground" />
                )}
                <Switch
                  id={row.settingKey}
                  checked={values[row.key]}
                  disabled={pending && savingKey === row.settingKey}
                  onCheckedChange={(checked) => toggle(row, checked)}
                  aria-label={row.title}
                />
              </div>
            </div>
          </div>
        );
      })}

      {/* Confirmation dialog — flips only after Confirm */}
      <AlertDialog
        open={confirmRow !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmRow(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmRow?.next
                ? `Enable ${confirmRow.row.title}?`
                : `Disable ${confirmRow?.row.title}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmRow
                ? confirmRow.next
                  ? confirmRow.row.impact.on
                  : confirmRow.row.impact.off
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (!confirmRow) return;
                const { row, next } = confirmRow;
                setConfirmRow(null);
                applyToggle(row, next);
              }}
              disabled={pending}
            >
              {(pending || savingKey !== null) && (
                <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
              )}
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
