import { auth } from "@/auth";
import { MonitorOff } from "lucide-react";
import { getUserAccessSettings } from "@/lib/access-settings";
import StudentShell from "@/components/student-role/student-shell";

// Session-dependent shell (auth() -> headers()) — opt the whole /student
// segment out of static prerendering (see admin/layout.tsx for rationale).
export const dynamic = "force-dynamic";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // Channel switch (settings → Security tab): when the web API is disabled,
  // students may only use the desktop app. Already-signed-in web sessions
  // are blocked here too — the desktop app is unaffected (it authenticates
  // via the Bearer /api/desktop/* surface, not this layout).
  const access = await getUserAccessSettings();
  if (!access.webApi) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-950/40">
          <MonitorOff className="h-7 w-7 text-purple-600 dark:text-purple-400" aria-hidden />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Web access is disabled</h1>
          <p className="max-w-md text-sm text-muted-foreground">
            The administrator has disabled the web channel for student
            accounts. Please use the desktop application to access your
            courses, or contact your administrator for help.
          </p>
        </div>
      </div>
    );
  }

  return (
    <StudentShell
      name={session?.user?.name as string}
      email={session?.user?.email as string}
      image={session?.user?.image as string}
    >
      {children}
    </StudentShell>
  )
}
