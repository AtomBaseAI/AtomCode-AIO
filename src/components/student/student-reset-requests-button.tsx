"use client"

/**
 * "Reset Requests" entry button for the admin students page
 * (admin/students) — sits next to Import / Export.
 *
 * Shows the number of PENDING password-reset requests as a badge and links
 * to /students/resetpasswords. The link is panel-aware: the super admin
 * browses the mirrored /superadmin/* URLs (next.config fallback rewrite +
 * proxy canonicalization), so the target is derived from the current path
 * prefix instead of hard-coding /admin.
 */

import Link from "next/link"
import { usePathname } from "next/navigation"
import { KeyRound } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function StudentResetRequestsButton({ count }: { count: number }) {
    const pathname = usePathname() ?? ""
    // /superadmin/* browses the same pages — keep the sub-path mirrored.
    const panelPrefix = pathname.startsWith("/superadmin") ? "/superadmin" : "/admin"

    return (
        <Button
            variant="outline"
            asChild
            aria-label={`Password reset requests — ${count} pending`}
        >
            <Link href={`${panelPrefix}/students/resetpasswords`}>
                <KeyRound className="mr-2 size-4" />
                Reset Requests
                <Badge
                    variant={count > 0 ? "default" : "secondary"}
                    className="ml-2 h-5 min-w-5 px-1.5 tabular-nums"
                    aria-hidden
                >
                    {count}
                </Badge>
            </Link>
        </Button>
    )
}

export default StudentResetRequestsButton
