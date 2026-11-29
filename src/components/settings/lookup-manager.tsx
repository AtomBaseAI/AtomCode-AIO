"use client";

// Admin → Settings → System — Batch & Department management.
// Two tables with an Add button each; entries are stored in the database and
// served dynamically to every form and table filter via /api/lookups.
//
// Each row shows the LIVE student count assigned to it. Deleting is a
// PIN-protected SMART delete: the dialog previews the exact impact
// (students — and staff, for departments — that will be unassigned), the
// super admin confirms with the 4-digit auth-code PIN, and the server
// unassigns every affected account before removing the entry.

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  BookA,
  CalendarClock,
  LoaderIcon,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { syncLookups } from "@/hooks/use-lookups";

export type BatchRow = { id: string; value: string; studentCount: number };
export type DepartmentRow = {
  id: string;
  value: string;
  label: string;
  studentCount: number;
};

type LookupItem =
  | { type: "batch"; id: string; value: string; label?: undefined }
  | { type: "department"; id: string; value: string; label: string };

async function mutate(
  method: "POST" | "DELETE",
  body: Record<string, string>
): Promise<{
  error?: string;
  item?: LookupItem;
  unassignedUsers?: number;
  unassignedStaff?: number;
}> {
  const res = await fetch("/api/admin/lookups", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    item?: { id: string; value: string; label?: string };
    unassignedUsers?: number;
    unassignedStaff?: number;
  };
  if (!res.ok) return { error: data.error ?? "Something went wrong!" };
  if (data.item) {
    return {
      item: {
        type: body.type as "batch" | "department",
        id: data.item.id,
        value: data.item.value,
        label: data.item.label,
      } as LookupItem,
    };
  }
  return {
    unassignedUsers: data.unassignedUsers,
    unassignedStaff: data.unassignedStaff,
  };
}

function StudentCountBadge({ count }: { count: number }) {
  return (
    <Badge
      variant="outline"
      className="flex-shrink-0 gap-1 text-xs font-normal text-muted-foreground"
      title={`${count} student${count === 1 ? "" : "s"} assigned`}
    >
      <Users className="h-3 w-3" aria-hidden />
      {count}
    </Badge>
  );
}

function LookupTable({
  title,
  singular,
  icon,
  placeholder,
  rows,
  type,
  emptyHint,
  onAdded,
  onDeleted,
}: {
  title: string;
  singular: string;
  icon: React.ReactNode;
  placeholder: string;
  rows: BatchRow[] | DepartmentRow[];
  type: "batch" | "department";
  emptyHint: string;
  onAdded: (item: LookupItem) => void;
  onDeleted: (type: "batch" | "department", id: string) => void;
}) {
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  // Smart-delete dialog state.
  const [deleteTarget, setDeleteTarget] = useState<
    (BatchRow | DepartmentRow) | null
  >(null);
  const [pin, setPin] = useState("");

  const add = () => {
    const label = value.trim();
    if (!label) return;
    startTransition(async () => {
      try {
        const res = await mutate("POST", { type, label });
        if (res.error || !res.item) {
          toast.error(res.error ?? "Something went wrong!");
          return;
        }
        setValue("");
        onAdded(res.item);
        await syncLookups(true);
        toast.success(`${label} added to ${title.toLowerCase()}`);
      } catch {
        toast.error("Something went wrong!");
      }
    });
  };

  /** Opens the confirmation dialog for a row. */
  const requestDelete = (row: BatchRow | DepartmentRow) => {
    if (row.id.startsWith("default-")) return;
    setPin("");
    setDeleteTarget(row);
  };

  /** Confirms the smart delete with the entered super admin PIN. */
  const confirmDelete = () => {
    if (!deleteTarget || pin.length !== 4) return;
    const target = deleteTarget;
    const display =
      type === "department"
        ? (target as DepartmentRow).label
        : (target as BatchRow).value;
    setBusyId(target.id);
    startTransition(async () => {
      try {
        const res = await mutate("DELETE", { type, id: target.id, pin });
        if (res.error) {
          toast.error(res.error);
          return;
        }
        onDeleted(type, target.id);
        await syncLookups(true);
        const unassigned = res.unassignedUsers ?? 0;
        const staffUnassigned = res.unassignedStaff ?? 0;
        toast.success(
          `"${display}" deleted — ${unassigned} student${unassigned === 1 ? "" : "s"} unassigned${
            type === "department" && staffUnassigned > 0
              ? `, ${staffUnassigned} staff member${staffUnassigned === 1 ? "" : "s"} unassigned`
              : ""
          }`
        );
        setDeleteTarget(null);
        setPin("");
      } catch {
        toast.error("Something went wrong!");
      } finally {
        setBusyId(null);
      }
    });
  };

  const displayOf = (row: BatchRow | DepartmentRow) =>
    type === "department"
      ? (row as DepartmentRow).label
      : (row as BatchRow).value;

  const isDialogBusy = Boolean(pending && busyId === deleteTarget?.id);

  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          {icon}
          {title}
          <Badge variant="secondary" className="font-mono text-xs">
            {rows.length}
          </Badge>
        </div>
      </div>

      <div className="mb-3 flex gap-2">
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          aria-label={`New ${singular} name`}
          className="h-9"
          maxLength={40}
          disabled={pending}
        />
        <Button
          type="button"
          size="sm"
          className="h-9 gap-1.5"
          onClick={add}
          disabled={pending || value.trim() === ""}
        >
          {pending ? (
            <LoaderIcon className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Plus className="h-4 w-4" aria-hidden />
          )}
          Add
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {emptyHint}
        </p>
      ) : (
        <ScrollArea className="h-64 rounded-md border bg-background">
          <ul className="divide-y">
            {rows.map((row) => {
              const display = displayOf(row);
              const isFallback = row.id.startsWith("default-");
              return (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium">{display}</p>
                      <StudentCountBadge count={row.studentCount} />
                    </div>
                    {type === "department" && (
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        value: {(row as DepartmentRow).value}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 flex-shrink-0 text-muted-foreground hover:text-destructive"
                    aria-label={`Delete ${display}`}
                    disabled={isFallback || (pending && busyId === row.id)}
                    onClick={() => requestDelete(row)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      )}

      {/* PIN-protected smart-delete confirmation */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isDialogBusy) {
            setDeleteTarget(null);
            setPin("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-destructive" aria-hidden />
              Delete {singular.toLowerCase()} &ldquo;
              {deleteTarget ? displayOf(deleteTarget) : ""}
              &rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  This is a smart delete: every account carrying this{" "}
                  {singular.toLowerCase()} is unassigned automatically before
                  the entry is removed, so no stale values remain in forms or
                  filters.
                </p>
                <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                      Students assigned
                    </span>
                    <span className="font-semibold">
                      {deleteTarget?.studentCount ?? 0} will be unassigned
                    </span>
                  </div>
                  {type === "department" && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Staff members assigned to this department are unassigned
                      as well.
                    </p>
                  )}
                </div>
                <div className="space-y-2 pt-1">
                  <p className="font-medium text-foreground">
                    Enter the 4-digit super admin PIN to confirm
                  </p>
                  <InputOTP
                    maxLength={4}
                    value={pin}
                    onChange={setPin}
                    disabled={isDialogBusy}
                    aria-label="Super admin PIN"
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDialogBusy}>
              Cancel
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmDelete}
              disabled={pin.length !== 4 || isDialogBusy}
            >
              {isDialogBusy ? (
                <LoaderIcon className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" aria-hidden />
              )}
              Delete {singular.toLowerCase()}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function LookupManager({
  initialBatches,
  initialDepartments,
}: {
  initialBatches: BatchRow[];
  initialDepartments: DepartmentRow[];
}) {
  const [batches, setBatches] = useState<BatchRow[]>(initialBatches);
  const [departments, setDepartments] = useState<DepartmentRow[]>(initialDepartments);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <LookupTable
        title="Batches"
        singular="Batch"
        type="batch"
        icon={<CalendarClock className="h-4 w-4 text-purple-600" aria-hidden />}
        placeholder="e.g. 2027-2031"
        rows={batches}
        emptyHint="No batches yet — add one above."
        onAdded={(item) =>
          item.type === "batch" &&
          setBatches((rows) =>
            [...rows, { id: item.id, value: item.value, studentCount: 0 }].sort(
              (a, b) => a.value.localeCompare(b.value)
            )
          )
        }
        onDeleted={(type, id) =>
          type === "batch" &&
          setBatches((rows) => rows.filter((r) => r.id !== id))
        }
      />
      <LookupTable
        title="Departments"
        singular="Department"
        type="department"
        icon={<BookA className="h-4 w-4 text-purple-600" aria-hidden />}
        placeholder="e.g. Robotics"
        rows={departments}
        emptyHint="No departments yet — add one above."
        onAdded={(item) =>
          item.type === "department" &&
          setDepartments((rows) =>
            [
              ...rows,
              { id: item.id, value: item.value, label: item.label, studentCount: 0 },
            ].sort((a, b) => a.label.localeCompare(b.label))
          )
        }
        onDeleted={(type, id) =>
          type === "department" &&
          setDepartments((rows) => rows.filter((r) => r.id !== id))
        }
      />
    </div>
  );
}
