"use client";

// ATOM AI Assistant configuration (settings → System tab, super admin only).
//
// - Master Switch: flips instantly and optimistically — when OFF the tutor
//   disappears from student practice pages and every AI action/API refuses.
// - API key: stored in the DB (Setting KV). The stored value never returns
//   to the client — only a "Configured" state. An empty save clears the key
//   so the server env (OPENAI_API_KEY) applies again.
// - Model: DB override with the same clear-to-env semantics.
//
// Env fallbacks are surfaced as read-only hints so the admin always knows
// which credential is actually in effect.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BadgeCheck, Bot, CircleOff, KeyRound, LoaderIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import { updateAiAssistantSettings } from "@/actions/settings";

export type AiAssistantConfig = {
  /** Master switch current state. */
  enabled: boolean;
  /** True when a DB-stored API key exists (value never leaves the server). */
  hasApiKey: boolean;
  /** True when the server env has OPENAI_API_KEY (fallback credential). */
  envKeyConfigured: boolean;
  /** DB model override, or null when env/default applies. */
  model: string | null;
  /** Effective default model from env (or "gpt-4o-mini"). */
  envModel: string;
};

export function AiAssistantSettings({ initial }: { initial: AiAssistantConfig }) {
  const [enabled, setEnabled] = useState(initial.enabled);
  const [hasApiKey, setHasApiKey] = useState(initial.hasApiKey);
  const [model, setModel] = useState(initial.model);
  const [keyInput, setKeyInput] = useState("");
  const [modelInput, setModelInput] = useState("");
  const [pending, startTransition] = useTransition();
  const [toggling, setToggling] = useState(false);
  const [savingField, setSavingField] = useState<"key" | "model" | "clear-key" | "clear-model" | null>(null);
  // Confirmation dialog state — the switch writes only after Confirm.
  const [confirmNext, setConfirmNext] = useState<boolean | null>(null);
  const router = useRouter();

  /** Master switch — saves immediately, reverts on failure. */
  const toggleEnabled = (next: boolean) => {
    const prev = enabled;
    setEnabled(next);
    setToggling(true);
    startTransition(async () => {
      try {
        const res = await updateAiAssistantSettings({ enabled: next });
        if (res.error) {
          setEnabled(prev);
          toast.error(res.error);
        } else {
          toast.success(
            next
              ? "ATOM AI Assistant enabled — visible to students"
              : "ATOM AI Assistant turned off — hidden from students"
          );
          // Sync the router cache with the saved value so re-visiting the
          // settings page never shows the pre-toggle state.
          router.refresh();
        }
      } catch {
        setEnabled(prev);
        toast.error("Something went wrong!");
      } finally {
        setToggling(false);
      }
    });
  };

  /** Saves the API key (non-empty) or clears it (empty string). */
  const saveKey = (value: string) => {
    setSavingField(value === "" ? "clear-key" : "key");
    startTransition(async () => {
      try {
        const res = await updateAiAssistantSettings({ apiKey: value });
        if (res.error) {
          toast.error(res.error);
        } else {
          setHasApiKey(value !== "");
          setKeyInput("");
          toast.success(
            value === ""
              ? "API key cleared — server env key applies (if any)"
              : "API key saved to the database"
          );
        }
      } catch {
        toast.error("Something went wrong!");
      } finally {
        setSavingField(null);
      }
    });
  };

  /** Saves the model override or clears it back to env/default. */
  const saveModel = (value: string) => {
    setSavingField(value === "" ? "clear-model" : "model");
    startTransition(async () => {
      try {
        const res = await updateAiAssistantSettings({ model: value });
        if (res.error) {
          toast.error(res.error);
        } else {
          setModel(value === "" ? null : value);
          setModelInput("");
          toast.success(
            value === ""
              ? "Model override cleared — default applies"
              : `Model set to "${value}"`
          );
        }
      } catch {
        toast.error("Something went wrong!");
      } finally {
        setSavingField(null);
      }
    });
  };

  const effectiveModel = model ?? initial.envModel;
  const keyState = hasApiKey ? (
    <Badge
      variant="outline"
      className="border-green-600/40 bg-green-500/10 text-green-600 dark:text-green-400"
    >
      <BadgeCheck className="mr-1 h-3 w-3" aria-hidden />
      Configured (saved)
    </Badge>
  ) : initial.envKeyConfigured ? (
    <Badge
      variant="outline"
      className="border-green-600/40 bg-green-500/10 text-green-600 dark:text-green-400"
    >
      <BadgeCheck className="mr-1 h-3 w-3" aria-hidden />
      Configured (env)
    </Badge>
  ) : (
    <Badge
      variant="outline"
      className="border-amber-600/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
    >
      <CircleOff className="mr-1 h-3 w-3" aria-hidden />
      Not configured
    </Badge>
  );

  return (
    <div className="space-y-1 text-sm">
      {/* Master switch */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <Label
            htmlFor="ai-assistant-enabled"
            className="text-sm font-medium leading-none"
          >
            ATOM AI Assistant
          </Label>
          <p className="text-sm text-muted-foreground">
            {enabled
              ? "Enabled — students see the ATOM AI tutor on submitted practice code."
              : "Turned off — the tutor is hidden from students and blocked server-side."}
          </p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2 pt-1">
          {toggling && (
            <LoaderIcon className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
          <Switch
            id="ai-assistant-enabled"
            checked={enabled}
            disabled={toggling}
            onCheckedChange={(next) => setConfirmNext(next)}
            aria-label="Toggle ATOM AI Assistant"
          />
        </div>
      </div>

      <Separator className="my-4" />

      {/* API key */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">OpenAI API key</span>
          {keyState}
        </div>
        <div className="flex flex-wrap gap-2">
          <Input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder={
              hasApiKey
                ? "•••••••••••••••• (saved) — enter a new key to replace"
                : "sk-..."
            }
            aria-label="New OpenAI API key"
            className="h-9 flex-1 font-mono"
            autoComplete="off"
            disabled={pending}
          />
          <Button
            type="button"
            size="sm"
            className="h-9 gap-1.5"
            onClick={() => saveKey(keyInput.trim())}
            disabled={pending || keyInput.trim() === ""}
          >
            {savingField === "key" ? (
              <LoaderIcon className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <KeyRound className="h-4 w-4" aria-hidden />
            )}
            Save key
          </Button>
          {hasApiKey && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => saveKey("")}
              disabled={pending}
            >
              {savingField === "clear-key" && (
                <LoaderIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
              )}
              Clear
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {hasApiKey
            ? "The key is stored server-side and never shown again."
            : initial.envKeyConfigured
              ? "Using the server environment key (OPENAI_API_KEY) — save a key above to override it."
              : "No key yet — the tutor answers with a 'not configured' message until one is set."}
        </p>
      </div>

      <Separator className="my-4" />

      {/* Model */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Model</span>
          <span className="font-medium">{effectiveModel}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Input
            value={modelInput}
            onChange={(e) => setModelInput(e.target.value)}
            placeholder={model ? "e.g. gpt-4o-mini (override active)" : `default: ${initial.envModel}`}
            aria-label="Model override"
            className="h-9 flex-1 font-mono"
            disabled={pending}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-9 gap-1.5"
            onClick={() => saveModel(modelInput.trim())}
            disabled={pending || modelInput.trim() === ""}
          >
            {savingField === "model" && (
              <LoaderIcon className="h-3.5 w-3.5 animate-spin" aria-hidden />
            )}
            Save model
          </Button>
          {model && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => saveModel("")}
              disabled={pending}
            >
              {savingField === "clear-model" && (
                <LoaderIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
              )}
              Reset
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          <Bot className="mr-1 inline h-3 w-3" aria-hidden />
          Leave empty to use the server default ({initial.envModel}). Applies to
          every new ATOM AI request immediately.
        </p>
      </div>

      {/* Confirmation dialog — the master switch writes only after Confirm */}
      <AlertDialog
        open={confirmNext !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmNext(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmNext
                ? "Enable ATOM AI Assistant?"
                : "Turn off ATOM AI Assistant?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmNext
                ? "Students will see the ATOM AI tutor on their submitted practice code again."
                : "The tutor will disappear from every student account and all AI requests will be blocked server-side, effective immediately."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={toggling}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                const next = confirmNext;
                setConfirmNext(null);
                if (next !== null) toggleEnabled(next);
              }}
              disabled={toggling}
            >
              {toggling && <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
