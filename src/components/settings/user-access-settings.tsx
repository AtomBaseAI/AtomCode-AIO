"use client";

// Student access-channel switches (settings → Security tab, super admin only).
//
// Two independent channels reach the platform for students:
//   - Web  (browser app, /student/*, session cookies)
//   - Desktop (Electron app, /api/desktop/* Bearer API)
// Each Switch is optimistic: it flips immediately, reverts on failure.
// Turning a channel off blocks it SERVER-side too — a flipped switch is
// never cosmetic: web-off rejects student sign-ins and pages, desktop-off
// rejects every desktop API call including token minting.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LoaderIcon, Monitor, Globe } from "lucide-react";

import { Switch } from "@/components/ui/switch";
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

import { updateUserAccessSetting } from "@/actions/settings";

export type UserAccessConfig = {
  webApi: boolean;
  desktopApi: boolean;
};

const ROWS: {
  key: "access.userWebApi" | "access.userDesktopApi";
  title: string;
  description: string;
  offHint: string;
}[] = [
  {
    key: "access.userWebApi",
    title: "User web API",
    description:
      "Students sign in and use the platform through the browser app (/student).",
    offHint:
      "Web is off — students can only reach the platform through the desktop app.",
  },
  {
    key: "access.userDesktopApi",
    title: "User desktop API",
    description:
      "Students sign in and use the platform through the desktop app (Bearer /api/desktop).",
    offHint:
      "Desktop is off — students can only reach the platform through the web app.",
  },
];

export function UserAccessSettings({ initial }: { initial: UserAccessConfig }) {
  const [values, setValues] = useState<UserAccessConfig>(initial);
  const [pending, startTransition] = useTransition();
  const [savingKey, setSavingKey] = useState<string | null>(null);
  // Confirmation dialog state — the switch writes only after Confirm.
  const [confirmRow, setConfirmRow] = useState<{
    row: (typeof ROWS)[number];
    next: boolean;
  } | null>(null);
  const router = useRouter();

  const toggle = (
    row: (typeof ROWS)[number],
    next: boolean
  ) => {
    const prev = values[row.key === "access.userWebApi" ? "webApi" : "desktopApi"];
    setValues((v) => ({
      ...v,
      [row.key === "access.userWebApi" ? "webApi" : "desktopApi"]: next,
    }));
    setSavingKey(row.key);
    startTransition(async () => {
      try {
        const res = await updateUserAccessSetting({ key: row.key, value: next });
        if (res.error) {
          setValues((v) => ({
            ...v,
            [row.key === "access.userWebApi" ? "webApi" : "desktopApi"]: prev,
          }));
          toast.error(res.error);
        } else {
          toast.success(`${row.title} ${next ? "enabled" : "disabled"}`);
          // Warn when the flip leaves students with no channel at all.
          const now = {
            webApi:
              row.key === "access.userWebApi" ? next : values.webApi,
            desktopApi:
              row.key === "access.userDesktopApi" ? next : values.desktopApi,
          };
          if (!now.webApi && !now.desktopApi) {
            toast.warning(
              "Both channels are off — students cannot access the platform until one is re-enabled."
            );
          }
          // Sync the router cache with the saved value so re-visiting the
          // settings page never shows the pre-toggle state.
          router.refresh();
        }
      } catch {
        setValues((v) => ({
          ...v,
          [row.key === "access.userWebApi" ? "webApi" : "desktopApi"]: prev,
        }));
        toast.error("Something went wrong!");
      } finally {
        setSavingKey(null);
      }
    });
  };

  const bothOff = !values.webApi && !values.desktopApi;

  return (
    <div className="space-y-1">
      {ROWS.map((row, i) => {
        const isEnabled = row.key === "access.userWebApi" ? values.webApi : values.desktopApi;
        return (
          <div key={row.key}>
            {i > 0 && <Separator className="my-4" />}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <Label
                  htmlFor={row.key}
                  className="flex items-center gap-1.5 text-sm font-medium leading-none"
                >
                  {row.key === "access.userWebApi" ? (
                    <Globe className="h-3.5 w-3.5 text-purple-600" aria-hidden />
                  ) : (
                    <Monitor className="h-3.5 w-3.5 text-purple-600" aria-hidden />
                  )}
                  {row.title}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {isEnabled ? row.description : row.offHint}
                </p>
              </div>
              <div className="flex flex-shrink-0 items-center gap-2 pt-1">
                {savingKey === row.key && (
                  <LoaderIcon className="h-4 w-4 animate-spin text-muted-foreground" />
                )}
                <Switch
                  id={row.key}
                  checked={isEnabled}
                  disabled={pending && savingKey === row.key}
                  onCheckedChange={(checked) => setConfirmRow({ row, next: checked })}
                  aria-label={row.title}
                />
              </div>
            </div>
          </div>
        );
      })}

      {bothOff && (
        <p
          role="alert"
          className="rounded-md border border-amber-600/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400"
        >
          Both channels are disabled — students cannot access the platform
          until at least one is re-enabled.
        </p>
      )}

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
                  ? `Students will be able to sign in and use the platform through this channel again.`
                  : `${confirmRow.row.offHint} The change blocks this channel server-side too, effective immediately.`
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
                toggle(row, next);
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
