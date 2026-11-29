"use client"

/**
 * Topics management view for /admin/questions-groups/[gid]/topics.
 *
 * - Search box filters topics and sub topics by name.
 * - "Create Topic" / "Create Sub Topic" dialogs on the toolbar.
 * - Topics render as cards; opening a card's accordion reveals its sub
 *   topics with rename / delete actions (the default "general" topic and
 *   the "general" sub topics are protected).
 * - Each accordion header shows code vs MCQ question counts as separate
 *   badges (Code2 / Puzzle icons); sub topic rows repeat the same counts
 *   with matching icons.
 * - Import / Export / Download CSV via TopicsImportExportMenu.
 * - Lab groups additionally get a "Companies" tab to manage the group's
 *   company registry (create / rename / delete, with per-tag counts).
 */

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
    Building2,
    ChevronDown,
    Code2,
    FolderTree,
    LoaderIcon,
    ListTree,
    Pencil,
    Plus,
    Puzzle,
    Search,
    SearchX,
    Trash,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    ConfirmDeleteInput,
    isConfirmDeleteText,
} from "@/components/ui/confirm-delete"
import { TopicCombobox } from "@/components/question/topic-select"

export interface SubTopicViewData {
    id: string
    name: string
    isDefault: boolean
    /** Total questions (code + mcq) in this group tagged with this sub topic. */
    questionCount: number
    /** Code questions in this group tagged with this sub topic. */
    codeCount: number
    /** MCQ questions in this group tagged with this sub topic. */
    mcqCount: number
}

export interface TopicViewData {
    id: string
    name: string
    isDefault: boolean
    /** Total questions (code + mcq) in this group tagged with this topic. */
    questionCount: number
    /** Code questions in this group tagged with this topic. */
    codeCount: number
    /** MCQ questions in this group tagged with this topic. */
    mcqCount: number
    subtopics: SubTopicViewData[]
}

export interface CompanyViewData {
    id: string
    name: string
    /** Code questions in this group tagged with this company. */
    codeCount: number
    /** MCQ questions in this group tagged with this company. */
    mcqCount: number
}

interface TopicsViewProps {
    groupId: string
    groupTitle: string
    topics: TopicViewData[]
    /** "course" (default) or "lab" — lab groups also manage companies. */
    groupType?: string
    companies: CompanyViewData[]
}

/** Delete dialog with the shared phrase confirmation. */
function PhraseConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel,
    onConfirm,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    description: string
    confirmLabel: string
    onConfirm: () => void
}) {
    const [confirmText, setConfirmText] = useState("")
    const [busy, setBusy] = useState(false)

    const close = (next: boolean) => {
        setConfirmText("")
        onOpenChange(next)
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!busy) close(next)
            }}
        >
            <DialogContent className="sm:max-w-[440px]">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-3">
                    <ConfirmDeleteInput
                        value={confirmText}
                        onValueChange={setConfirmText}
                    />
                    <DialogFooter className="grid w-full grid-cols-2 gap-2 sm:justify-end">
                        <DialogClose asChild>
                            <Button className="w-full">Cancel</Button>
                        </DialogClose>
                        <Button
                            variant="destructive"
                            className="w-full"
                            disabled={busy || !isConfirmDeleteText(confirmText)}
                            onClick={() => {
                                setBusy(true)
                                onConfirm()
                                setBusy(false)
                                close(false)
                            }}
                        >
                            {busy && (
                                <LoaderIcon className="mr-2 size-4 animate-spin" />
                            )}
                            {confirmLabel}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    )
}

/**
 * Topic cards flow into independent columns (1 on mobile, 2 on md, 3 on
 * xl). Expanding a card only grows its own column and pushes the cards
 * below it down — sibling cards in the same row are never affected.
 */
function useColumnCount() {
    const [count, setCount] = useState(1)
    useEffect(() => {
        const xl = window.matchMedia("(min-width: 1280px)")
        const md = window.matchMedia("(min-width: 768px)")
        const update = () => setCount(xl.matches ? 3 : md.matches ? 2 : 1)
        update()
        xl.addEventListener("change", update)
        md.addEventListener("change", update)
        return () => {
            xl.removeEventListener("change", update)
            md.removeEventListener("change", update)
        }
    }, [])
    return count
}

export function TopicsView({
    groupId,
    groupTitle,
    topics,
    groupType = "course",
    companies,
}: TopicsViewProps) {
    const router = useRouter()
    const [search, setSearch] = useState("")

    // ── Create topic ────────────────────────────────────────────────────
    const [createTopicOpen, setCreateTopicOpen] = useState(false)
    const [newTopicName, setNewTopicName] = useState("")
    const [creatingTopic, setCreatingTopic] = useState(false)
    const [createTopicError, setCreateTopicError] = useState("")

    const submitCreateTopic = async () => {
        const name = newTopicName.trim()
        if (!name) {
            setCreateTopicError("Topic name is required")
            return
        }
        setCreatingTopic(true)
        setCreateTopicError("")
        try {
            const res = await fetch(
                `/api/question-groups/${groupId}/topics/create`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name }),
                }
            )
            const data = await res.json().catch(() => null)
            if (!res.ok) {
                setCreateTopicError(data?.error ?? "Failed to create topic.")
                return
            }
            toast.success(data?.success ?? "Topic created.")
            setCreateTopicOpen(false)
            setNewTopicName("")
            router.refresh()
        } catch {
            setCreateTopicError("Network error — please try again.")
        } finally {
            setCreatingTopic(false)
        }
    }

    // ── Create sub topic ────────────────────────────────────────────────
    const [createSubOpen, setCreateSubOpen] = useState(false)
    const [subTopicParent, setSubTopicParent] = useState("general")
    const [newSubName, setNewSubName] = useState("")
    const [creatingSub, setCreatingSub] = useState(false)
    const [createSubError, setCreateSubError] = useState("")

    const submitCreateSubTopic = async () => {
        const name = newSubName.trim()
        if (!name) {
            setCreateSubError("Sub topic name is required")
            return
        }
        const parent = topics.find(
            (t) => t.name.toLowerCase() === subTopicParent.toLowerCase()
        )
        if (!parent) {
            setCreateSubError("Select a topic first.")
            return
        }
        setCreatingSub(true)
        setCreateSubError("")
        try {
            const res = await fetch(
                `/api/question-groups/${groupId}/topics/${parent.id}/subtopics`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name }),
                }
            )
            const data = await res.json().catch(() => null)
            if (!res.ok) {
                setCreateSubError(data?.error ?? "Failed to create sub topic.")
                return
            }
            toast.success(data?.success ?? "Sub topic created.")
            setCreateSubOpen(false)
            setNewSubName("")
            setSubTopicParent("general")
            router.refresh()
        } catch {
            setCreateSubError("Network error — please try again.")
        } finally {
            setCreatingSub(false)
        }
    }

    // ── Rename / delete topic ───────────────────────────────────────────
    const [renameTopic, setRenameTopic] = useState<TopicViewData | null>(null)
    const [renameTopicName, setRenameTopicName] = useState("")
    const [renamingTopic, setRenamingTopic] = useState(false)
    const [renameTopicError, setRenameTopicError] = useState("")

    const submitRenameTopic = async () => {
        if (!renameTopic) return
        const name = renameTopicName.trim()
        if (!name) {
            setRenameTopicError("Topic name is required")
            return
        }
        setRenamingTopic(true)
        setRenameTopicError("")
        try {
            const res = await fetch(`/api/question-groups/${groupId}/topics`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ topicId: renameTopic.id, name }),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok) {
                setRenameTopicError(data?.error ?? "Failed to rename topic.")
                return
            }
            toast.success(data?.success ?? "Topic renamed.")
            setRenameTopic(null)
            router.refresh()
        } catch {
            setRenameTopicError("Network error — please try again.")
        } finally {
            setRenamingTopic(false)
        }
    }

    const [deleteTopic, setDeleteTopic] = useState<TopicViewData | null>(null)

    const confirmDeleteTopic = async () => {
        if (!deleteTopic) return
        try {
            const res = await fetch(`/api/question-groups/${groupId}/topics`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ topicId: deleteTopic.id }),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok) {
                toast.error(data?.error ?? "Failed to delete topic.")
                return
            }
            toast.success(data?.success ?? "Topic deleted.")
            router.refresh()
        } catch {
            toast.error("Network error — please try again.")
        }
    }

    // ── Rename / delete sub topic ───────────────────────────────────────
    const [renameSub, setRenameSub] = useState<{
        topic: TopicViewData
        sub: SubTopicViewData
    } | null>(null)
    const [renameSubName, setRenameSubName] = useState("")
    const [renamingSub, setRenamingSub] = useState(false)
    const [renameSubError, setRenameSubError] = useState("")

    const submitRenameSub = async () => {
        if (!renameSub) return
        const name = renameSubName.trim()
        if (!name) {
            setRenameSubError("Sub topic name is required")
            return
        }
        setRenamingSub(true)
        setRenameSubError("")
        try {
            const res = await fetch(
                `/api/question-groups/${groupId}/topics/${renameSub.topic.id}/subtopics`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ subTopicId: renameSub.sub.id, name }),
                }
            )
            const data = await res.json().catch(() => null)
            if (!res.ok) {
                setRenameSubError(data?.error ?? "Failed to rename sub topic.")
                return
            }
            toast.success(data?.success ?? "Sub topic renamed.")
            setRenameSub(null)
            router.refresh()
        } catch {
            setRenameSubError("Network error — please try again.")
        } finally {
            setRenamingSub(false)
        }
    }

    const [deleteSub, setDeleteSub] = useState<{
        topic: TopicViewData
        sub: SubTopicViewData
    } | null>(null)

    const confirmDeleteSub = async () => {
        if (!deleteSub) return
        try {
            const res = await fetch(
                `/api/question-groups/${groupId}/topics/${deleteSub.topic.id}/subtopics`,
                {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ subTopicId: deleteSub.sub.id }),
                }
            )
            const data = await res.json().catch(() => null)
            if (!res.ok) {
                toast.error(data?.error ?? "Failed to delete sub topic.")
                return
            }
            toast.success(data?.success ?? "Sub topic deleted.")
            router.refresh()
        } catch {
            toast.error("Network error — please try again.")
        }
    }

    // ── Companies (lab groups) ──────────────────────────────────────
    const [companySearch, setCompanySearch] = useState("")

    const filteredCompanies = useMemo(() => {
        const q = companySearch.trim().toLowerCase()
        if (!q) return companies
        return companies.filter((c) => c.name.toLowerCase().includes(q))
    }, [companies, companySearch])

    // ── Create company ──────────────────────────────────────────────
    const [createCompanyOpen, setCreateCompanyOpen] = useState(false)
    const [newCompanyName, setNewCompanyName] = useState("")
    const [creatingCompany, setCreatingCompany] = useState(false)
    const [createCompanyError, setCreateCompanyError] = useState("")

    const submitCreateCompany = async () => {
        const name = newCompanyName.trim()
        if (!name) {
            setCreateCompanyError("Company name is required")
            return
        }
        setCreatingCompany(true)
        setCreateCompanyError("")
        try {
            const res = await fetch(
                `/api/question-groups/${groupId}/companies/create`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name }),
                }
            )
            const data = await res.json().catch(() => null)
            if (!res.ok) {
                setCreateCompanyError(
                    data?.error ?? "Failed to create company."
                )
                return
            }
            toast.success(data?.success ?? "Company created.")
            setCreateCompanyOpen(false)
            setNewCompanyName("")
            router.refresh()
        } catch {
            setCreateCompanyError("Network error — please try again.")
        } finally {
            setCreatingCompany(false)
        }
    }

    // ── Rename / delete company ─────────────────────────────────────
    const [renameCompany, setRenameCompany] =
        useState<CompanyViewData | null>(null)
    const [renameCompanyName, setRenameCompanyName] = useState("")
    const [renamingCompany, setRenamingCompany] = useState(false)
    const [renameCompanyError, setRenameCompanyError] = useState("")

    const submitRenameCompany = async () => {
        if (!renameCompany) return
        const name = renameCompanyName.trim()
        if (!name) {
            setRenameCompanyError("Company name is required")
            return
        }
        setRenamingCompany(true)
        setRenameCompanyError("")
        try {
            const res = await fetch(
                `/api/question-groups/${groupId}/companies`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        companyId: renameCompany.id,
                        name,
                    }),
                }
            )
            const data = await res.json().catch(() => null)
            if (!res.ok) {
                setRenameCompanyError(
                    data?.error ?? "Failed to rename company."
                )
                return
            }
            toast.success(data?.success ?? "Company renamed.")
            setRenameCompany(null)
            router.refresh()
        } catch {
            setRenameCompanyError("Network error — please try again.")
        } finally {
            setRenamingCompany(false)
        }
    }

    const [deleteCompany, setDeleteCompany] =
        useState<CompanyViewData | null>(null)

    const confirmDeleteCompany = async () => {
        if (!deleteCompany) return
        try {
            const res = await fetch(
                `/api/question-groups/${groupId}/companies`,
                {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ companyId: deleteCompany.id }),
                }
            )
            const data = await res.json().catch(() => null)
            if (!res.ok) {
                toast.error(data?.error ?? "Failed to delete company.")
                return
            }
            toast.success(data?.success ?? "Company removed.")
            router.refresh()
        } catch {
            toast.error("Network error — please try again.")
        }
    }

    // ── Search filter ───────────────────────────────────────────────────
    const filteredTopics = useMemo(() => {
        const q = search.trim().toLowerCase()
        if (!q) return topics
        return topics.flatMap((t) => {
            const topicMatches = t.name.toLowerCase().includes(q)
            const matchingSubs = t.subtopics.filter((s) =>
                s.name.toLowerCase().includes(q)
            )
            if (topicMatches) return [t]
            if (matchingSubs.length > 0) {
                return [{ ...t, subtopics: matchingSubs }]
            }
            return []
        })
    }, [topics, search])

    // ── Independent card columns (masonry-style) ────────────────────────
    const columnCount = useColumnCount()
    const columns = useMemo(() => {
        const buckets: TopicViewData[][] = Array.from(
            { length: columnCount },
            () => []
        )
        filteredTopics.forEach((topic, index) => {
            buckets[index % columnCount]?.push(topic)
        })
        return buckets
    }, [filteredTopics, columnCount])

    // ── Topics area — toolbar + cards, shared verbatim by course & lab ──
    const topicsArea = (
        <>
            {/* Toolbar — search + create actions on one row */}
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full max-w-sm min-w-[220px] flex-1">
                    <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search topics or sub topics…"
                        className="pl-8"
                        aria-label="Search topics"
                    />
                </div>
                {search && (
                    <Button
                        variant="ghost"
                        className="h-8 px-2 lg:px-3"
                        onClick={() => setSearch("")}
                    >
                        Reset
                    </Button>
                )}
                <div className="ml-auto flex flex-wrap items-center gap-2">
                    <Button
                        className="gap-2 bg-orange-500 text-white hover:bg-orange-600"
                        onClick={() => {
                            setSubTopicParent("general")
                            setNewSubName("")
                            setCreateSubOpen(true)
                        }}
                    >
                        <ListTree className="size-4" />
                        Create Sub Topic
                    </Button>
                    <Button
                        className="gap-2 bg-green-600 text-white hover:bg-green-700"
                        onClick={() => {
                            setNewTopicName("")
                            setCreateTopicOpen(true)
                        }}
                    >
                        <Plus className="size-4" />
                        Create Topic
                    </Button>
                </div>
            </div>

            {/* Topic cards — independent columns; opening a card's accordion
                reveals its sub topics and only pushes cards below it in the
                same column down. */}
            {filteredTopics.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-10 text-center">
                    {search ? (
                        <SearchX className="size-8 text-muted-foreground" />
                    ) : (
                        <FolderTree className="size-8 text-muted-foreground" />
                    )}
                    <p className="text-muted-foreground">
                        {search
                            ? `No topics match "${search}".`
                            : "No topics yet — create one to get started."}
                    </p>
                </div>
            ) : (
                <Accordion type="multiple" className="w-full">
                    <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {columns.map((columnTopics, columnIndex) => (
                            <div
                                key={columnIndex}
                                className="flex flex-col gap-4"
                            >
                                {columnTopics.map((topic) => (
                                    <AccordionItem
                                        key={topic.id}
                                        value={topic.id}
                                        className="group/item overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm"
                                    >
                                        <div className="flex w-full items-center">
                                            <div className="flex min-w-0 flex-1">
                                                <AccordionTrigger className="w-full min-w-0 items-center px-4 py-3.5 hover:no-underline [&>svg]:hidden">
                                                    <span className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                                                        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]/item:rotate-180" />
                                                        <FolderTree className="size-4 shrink-0 text-primary" />
                                                        {/* w-0 + flex-1 keeps the nowrap title's min-content
                                                            contribution at 0 so the Radix header wrapper
                                                            can shrink and the name actually truncates. */}
                                                        <span
                                                            title={topic.name}
                                                            className="w-0 min-w-0 flex-1 truncate font-semibold"
                                                        >
                                                            {topic.name}
                                                        </span>
                                                        {topic.isDefault && (
                                                            <Badge
                                                                variant="outline"
                                                                className="shrink-0"
                                                            >
                                                                default
                                                            </Badge>
                                                        )}
                                                        <Badge
                                                            variant="outline"
                                                            aria-label={`${topic.codeCount} code question${topic.codeCount === 1 ? "" : "s"} tagged with this topic`}
                                                            title={`${topic.codeCount} code question${topic.codeCount === 1 ? "" : "s"} tagged with this topic`}
                                                            className="shrink-0 gap-1 border-primary/30 bg-primary/10 text-primary"
                                                        >
                                                            <Code2 className="size-3" />
                                                            <span className="tabular-nums">
                                                                {
                                                                    topic.codeCount
                                                                }
                                                            </span>
                                                        </Badge>
                                                        <Badge
                                                            variant="outline"
                                                            aria-label={`${topic.mcqCount} MCQ question${topic.mcqCount === 1 ? "" : "s"} tagged with this topic`}
                                                            title={`${topic.mcqCount} MCQ question${topic.mcqCount === 1 ? "" : "s"} tagged with this topic`}
                                                            className="shrink-0 gap-1 border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                                        >
                                                            <Puzzle className="size-3" />
                                                            <span className="tabular-nums">
                                                                {
                                                                    topic.mcqCount
                                                                }
                                                            </span>
                                                        </Badge>
                                                    </span>
                                                    <span className="ml-3 shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                                                        {
                                                            topic.subtopics.length
                                                        }{" "}
                                                        sub
                                                        {topic.subtopics.length ===
                                                        1
                                                            ? ""
                                                            : "s"}
                                                    </span>
                                                </AccordionTrigger>
                                            </div>
                                            <span className="flex shrink-0 items-center gap-1 pr-3">
                                                {!topic.isDefault && (
                                                    <>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-8 hover:bg-purple-700/10"
                                                            aria-label={`Rename topic ${topic.name}`}
                                                            onClick={() => {
                                                                setRenameTopic(
                                                                    topic
                                                                )
                                                                setRenameTopicName(
                                                                    topic.name
                                                                )
                                                                setRenameTopicError(
                                                                    ""
                                                                )
                                                            }}
                                                        >
                                                            <Pencil className="size-4 text-primary" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-8 text-destructive hover:bg-red-400/20"
                                                            aria-label={`Delete topic ${topic.name}`}
                                                            onClick={() =>
                                                                setDeleteTopic(
                                                                    topic
                                                                )
                                                            }
                                                        >
                                                            <Trash className="size-4" />
                                                        </Button>
                                                    </>
                                                )}
                                            </span>
                                        </div>
                                        <AccordionContent className="border-t bg-muted/40 px-4 pb-4 pt-3">
                                            {topic.subtopics.length === 0 ? (
                                                <p className="text-sm text-muted-foreground">
                                                    No sub topics yet — use
                                                    &ldquo;Create Sub
                                                    Topic&rdquo; to add one.
                                                </p>
                                            ) : (
                                                <ul className="grid gap-2">
                                                    {topic.subtopics.map(
                                                        (sub) => (
                                                            <li
                                                                key={sub.id}
                                                                className="flex min-w-0 items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2"
                                                            >
                                                                <span className="flex min-w-0 items-center gap-2">
                                                                    <ListTree className="size-3.5 shrink-0 text-muted-foreground" />
                                                                    <span className="truncate text-sm">
                                                                        {
                                                                            sub.name
                                                                        }
                                                                    </span>
                                                                    {sub.isDefault && (
                                                                        <Badge
                                                                            variant="outline"
                                                                            className="shrink-0 text-[10px]"
                                                                        >
                                                                            default
                                                                        </Badge>
                                                                    )}
                                                                </span>
                                                                <span className="ml-auto flex shrink-0 items-center gap-2">
                                                                    <span
                                                                        className="flex items-center gap-1 text-xs font-medium tabular-nums text-primary"
                                                                        title={`${sub.codeCount} code question${sub.codeCount === 1 ? "" : "s"} tagged with this sub topic`}
                                                                    >
                                                                        <Code2 className="size-3.5" />
                                                                        {
                                                                            sub.codeCount
                                                                        }
                                                                    </span>
                                                                    <span
                                                                        className="flex items-center gap-1 text-xs font-medium tabular-nums text-amber-600 dark:text-amber-400"
                                                                        title={`${sub.mcqCount} MCQ question${sub.mcqCount === 1 ? "" : "s"} tagged with this sub topic`}
                                                                    >
                                                                        <Puzzle className="size-3.5" />
                                                                        {
                                                                            sub.mcqCount
                                                                        }
                                                                    </span>
                                                                </span>
                                                                {!sub.isDefault && (
                                                                    <span className="flex shrink-0 items-center gap-0.5">
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="size-7 hover:bg-purple-700/10"
                                                                            aria-label={`Rename sub topic ${sub.name}`}
                                                                            onClick={() => {
                                                                                setRenameSub(
                                                                                    {
                                                                                        topic,
                                                                                        sub,
                                                                                    }
                                                                                )
                                                                                setRenameSubName(
                                                                                    sub.name
                                                                                )
                                                                                setRenameSubError(
                                                                                    ""
                                                                                )
                                                                            }}
                                                                        >
                                                                            <Pencil className="size-3.5 text-primary" />
                                                                        </Button>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="size-7 text-destructive hover:bg-red-400/20"
                                                                            aria-label={`Delete sub topic ${sub.name}`}
                                                                            onClick={() =>
                                                                                setDeleteSub(
                                                                                    {
                                                                                        topic,
                                                                                        sub,
                                                                                    }
                                                                                )
                                                                            }
                                                                        >
                                                                            <Trash className="size-3.5" />
                                                                        </Button>
                                                                    </span>
                                                                )}
                                                            </li>
                                                        )
                                                    )}
                                                </ul>
                                            )}
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </div>
                        ))}
                    </div>
                </Accordion>
            )}
        </>
    )

    // ── Companies area (lab groups) — search, create, registry rows ────
    const companiesArea = (
        <>
            {/* Toolbar — search + create company on one row */}
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full max-w-sm min-w-[220px] flex-1">
                    <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={companySearch}
                        onChange={(e) => setCompanySearch(e.target.value)}
                        placeholder="Search companies…"
                        className="pl-8"
                        aria-label="Search companies"
                    />
                </div>
                {companySearch && (
                    <Button
                        variant="ghost"
                        className="h-8 px-2 lg:px-3"
                        onClick={() => setCompanySearch("")}
                    >
                        Reset
                    </Button>
                )}
                <div className="ml-auto flex flex-wrap items-center gap-2">
                    <Button
                        className="gap-2 bg-purple-600 text-white hover:bg-purple-700"
                        onClick={() => {
                            setNewCompanyName("")
                            setCreateCompanyOpen(true)
                        }}
                    >
                        <Plus className="size-4" />
                        Create Company
                    </Button>
                </div>
            </div>

            {/* Company rows — one bordered card per registry entry */}
            {filteredCompanies.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-10 text-center">
                    <Building2 className="size-8 text-muted-foreground" />
                    <p className="text-muted-foreground">
                        {companySearch
                            ? `No companies match "${companySearch}".`
                            : "No companies yet — create one to get started."}
                    </p>
                </div>
            ) : (
                <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                    {filteredCompanies.map((company) => (
                        <div
                            key={company.id}
                            className="flex min-w-0 items-center gap-2 rounded-lg border bg-card p-3 text-card-foreground shadow-sm"
                        >
                            <Building2 className="size-4 shrink-0 text-primary" />
                            <span
                                title={company.name}
                                className="w-0 min-w-0 flex-1 truncate font-semibold"
                            >
                                {company.name}
                            </span>
                            <Badge
                                variant="outline"
                                aria-label={`${company.codeCount} code question${company.codeCount === 1 ? "" : "s"} tagged with this company`}
                                title={`${company.codeCount} code question${company.codeCount === 1 ? "" : "s"} tagged with this company`}
                                className="shrink-0 gap-1 border-primary/30 bg-primary/10 text-primary"
                            >
                                <Code2 className="size-3" />
                                <span className="tabular-nums">
                                    {company.codeCount}
                                </span>
                            </Badge>
                            <Badge
                                variant="outline"
                                aria-label={`${company.mcqCount} MCQ question${company.mcqCount === 1 ? "" : "s"} tagged with this company`}
                                title={`${company.mcqCount} MCQ question${company.mcqCount === 1 ? "" : "s"} tagged with this company`}
                                className="shrink-0 gap-1 border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            >
                                <Puzzle className="size-3" />
                                <span className="tabular-nums">
                                    {company.mcqCount}
                                </span>
                            </Badge>
                            <span className="flex shrink-0 items-center gap-1">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-8 hover:bg-purple-700/10"
                                    aria-label={`Rename company ${company.name}`}
                                    onClick={() => {
                                        setRenameCompany(company)
                                        setRenameCompanyName(company.name)
                                        setRenameCompanyError("")
                                    }}
                                >
                                    <Pencil className="size-4 text-primary" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-8 text-destructive hover:bg-red-400/20"
                                    aria-label={`Delete company ${company.name}`}
                                    onClick={() => setDeleteCompany(company)}
                                >
                                    <Trash className="size-4" />
                                </Button>
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </>
    )

    const isLab = groupType === "lab"

    return (
        <>
            {isLab ? (
                <Tabs defaultValue="topics" className="w-full gap-4">
                    <TabsList>
                        <TabsTrigger value="topics">
                            <FolderTree className="size-4" />
                            Topics & Sub Topics
                        </TabsTrigger>
                        <TabsTrigger value="companies">
                            <Building2 className="size-4" />
                            Companies
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="topics" className="space-y-2">
                        {topicsArea}
                    </TabsContent>
                    <TabsContent value="companies" className="mt-4 space-y-2">
                        {companiesArea}
                    </TabsContent>
                </Tabs>
            ) : (
                topicsArea
            )}

            {/* ── Create topic dialog ─────────────────────────────────── */}
            <Dialog
                open={createTopicOpen}
                onOpenChange={(next) => {
                    if (!creatingTopic) {
                        setCreateTopicOpen(next)
                        setCreateTopicError("")
                    }
                }}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Create Topic</DialogTitle>
                        <DialogDescription>
                            A new topic starts with the default
                            &quot;general&quot; sub topic.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Input
                            value={newTopicName}
                            onChange={(e) => setNewTopicName(e.target.value)}
                            placeholder="Topic name (e.g. DSA Basics)"
                            aria-label="Topic name"
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !creatingTopic) {
                                    void submitCreateTopic()
                                }
                            }}
                        />
                        {createTopicError && (
                            <p className="text-sm text-destructive">
                                {createTopicError}
                            </p>
                        )}
                        <DialogFooter className="grid w-full grid-cols-2 gap-2 sm:justify-end">
                            <DialogClose asChild>
                                <Button className="w-full">Cancel</Button>
                            </DialogClose>
                            <Button
                                className="w-full"
                                disabled={creatingTopic}
                                onClick={() => void submitCreateTopic()}
                            >
                                {creatingTopic && (
                                    <LoaderIcon className="mr-2 size-4 animate-spin" />
                                )}
                                Create
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            {/* ── Create sub topic dialog ─────────────────────────────── */}
            <Dialog
                open={createSubOpen}
                onOpenChange={(next) => {
                    if (!creatingSub) {
                        setCreateSubOpen(next)
                        setCreateSubError("")
                    }
                }}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Create Sub Topic</DialogTitle>
                        <DialogDescription>
                            Select the parent topic, then name the sub topic.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <div className="grid gap-1.5">
                            <span className="text-sm font-medium">Topic</span>
                            <TopicCombobox
                                options={
                                    topics.length > 0
                                        ? topics.map((t) => t.name)
                                        : ["general"]
                                }
                                value={subTopicParent}
                                onChange={setSubTopicParent}
                                placeholder="Select topic"
                                searchPlaceholder="Search topic…"
                                emptyText="No topic found."
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <span className="text-sm font-medium">
                                Sub topic name
                            </span>
                            <Input
                                value={newSubName}
                                onChange={(e) => setNewSubName(e.target.value)}
                                placeholder="Sub topic name (e.g. Loops)"
                                aria-label="Sub topic name"
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && !creatingSub) {
                                        void submitCreateSubTopic()
                                    }
                                }}
                            />
                        </div>
                        {createSubError && (
                            <p className="text-sm text-destructive">
                                {createSubError}
                            </p>
                        )}
                        <DialogFooter className="grid w-full grid-cols-2 gap-2 sm:justify-end">
                            <DialogClose asChild>
                                <Button className="w-full">Cancel</Button>
                            </DialogClose>
                            <Button
                                className="w-full"
                                disabled={creatingSub}
                                onClick={() => void submitCreateSubTopic()}
                            >
                                {creatingSub && (
                                    <LoaderIcon className="mr-2 size-4 animate-spin" />
                                )}
                                Create
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            {/* ── Rename topic dialog ─────────────────────────────────── */}
            <Dialog
                open={renameTopic !== null}
                onOpenChange={(next) => {
                    if (!next && !renamingTopic) setRenameTopic(null)
                }}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Rename Topic</DialogTitle>
                        <DialogDescription>
                            Questions in this group tagged with the old name
                            are retagged automatically.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Input
                            value={renameTopicName}
                            onChange={(e) => setRenameTopicName(e.target.value)}
                            placeholder="Topic name"
                            aria-label="New topic name"
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !renamingTopic) {
                                    void submitRenameTopic()
                                }
                            }}
                        />
                        {renameTopicError && (
                            <p className="text-sm text-destructive">
                                {renameTopicError}
                            </p>
                        )}
                        <DialogFooter className="grid w-full grid-cols-2 gap-2 sm:justify-end">
                            <DialogClose asChild>
                                <Button className="w-full">Cancel</Button>
                            </DialogClose>
                            <Button
                                className="w-full"
                                disabled={renamingTopic}
                                onClick={() => void submitRenameTopic()}
                            >
                                {renamingTopic && (
                                    <LoaderIcon className="mr-2 size-4 animate-spin" />
                                )}
                                Save
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            {/* ── Rename sub topic dialog ─────────────────────────────── */}
            <Dialog
                open={renameSub !== null}
                onOpenChange={(next) => {
                    if (!next && !renamingSub) setRenameSub(null)
                }}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>
                            Rename Sub Topic{renameSub ? ` in "${renameSub.topic.name}"` : ""}
                        </DialogTitle>
                        <DialogDescription>
                            Questions tagged with the old name are retagged
                            automatically.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Input
                            value={renameSubName}
                            onChange={(e) => setRenameSubName(e.target.value)}
                            placeholder="Sub topic name"
                            aria-label="New sub topic name"
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !renamingSub) {
                                    void submitRenameSub()
                                }
                            }}
                        />
                        {renameSubError && (
                            <p className="text-sm text-destructive">
                                {renameSubError}
                            </p>
                        )}
                        <DialogFooter className="grid w-full grid-cols-2 gap-2 sm:justify-end">
                            <DialogClose asChild>
                                <Button className="w-full">Cancel</Button>
                            </DialogClose>
                            <Button
                                className="w-full"
                                disabled={renamingSub}
                                onClick={() => void submitRenameSub()}
                            >
                                {renamingSub && (
                                    <LoaderIcon className="mr-2 size-4 animate-spin" />
                                )}
                                Save
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            {/* ── Delete topic confirm ────────────────────────────────── */}
            <PhraseConfirmDialog
                open={deleteTopic !== null}
                onOpenChange={(next) => {
                    if (!next) setDeleteTopic(null)
                }}
                title="Delete Topic"
                description={
                    deleteTopic
                        ? `This permanently deletes "${deleteTopic.name}" and its sub topics. Questions using them fall back to "general". This action cannot be undone.`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={() => void confirmDeleteTopic()}
            />

            {/* ── Delete sub topic confirm ────────────────────────────── */}
            <PhraseConfirmDialog
                open={deleteSub !== null}
                onOpenChange={(next) => {
                    if (!next) setDeleteSub(null)
                }}
                title="Delete Sub Topic"
                description={
                    deleteSub
                        ? `This permanently deletes "${deleteSub.sub.name}" from "${deleteSub.topic.name}". Questions using it fall back to "general". This action cannot be undone.`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={() => void confirmDeleteSub()}
            />

            {/* ── Create company dialog ──────────────────────────────── */}
            <Dialog
                open={createCompanyOpen}
                onOpenChange={(next) => {
                    if (!creatingCompany) {
                        setCreateCompanyOpen(next)
                        setCreateCompanyError("")
                    }
                }}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Create Company</DialogTitle>
                        <DialogDescription>
                            Companies are offered in the company picker on
                            this lab group&apos;s questions.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Input
                            value={newCompanyName}
                            onChange={(e) => setNewCompanyName(e.target.value)}
                            placeholder="Company name (e.g. Google)"
                            aria-label="Company name"
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !creatingCompany) {
                                    void submitCreateCompany()
                                }
                            }}
                        />
                        {createCompanyError && (
                            <p className="text-sm text-destructive">
                                {createCompanyError}
                            </p>
                        )}
                        <DialogFooter className="grid w-full grid-cols-2 gap-2 sm:justify-end">
                            <DialogClose asChild>
                                <Button className="w-full">Cancel</Button>
                            </DialogClose>
                            <Button
                                className="w-full"
                                disabled={creatingCompany}
                                onClick={() => void submitCreateCompany()}
                            >
                                {creatingCompany && (
                                    <LoaderIcon className="mr-2 size-4 animate-spin" />
                                )}
                                Create
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            {/* ── Rename company dialog ──────────────────────────────── */}
            <Dialog
                open={renameCompany !== null}
                onOpenChange={(next) => {
                    if (!next && !renamingCompany) setRenameCompany(null)
                }}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Rename Company</DialogTitle>
                        <DialogDescription>
                            Questions in this group tagged with the old name
                            are retagged automatically.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Input
                            value={renameCompanyName}
                            onChange={(e) =>
                                setRenameCompanyName(e.target.value)
                            }
                            placeholder="Company name"
                            aria-label="New company name"
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !renamingCompany) {
                                    void submitRenameCompany()
                                }
                            }}
                        />
                        {renameCompanyError && (
                            <p className="text-sm text-destructive">
                                {renameCompanyError}
                            </p>
                        )}
                        <DialogFooter className="grid w-full grid-cols-2 gap-2 sm:justify-end">
                            <DialogClose asChild>
                                <Button className="w-full">Cancel</Button>
                            </DialogClose>
                            <Button
                                className="w-full"
                                disabled={renamingCompany}
                                onClick={() => void submitRenameCompany()}
                            >
                                {renamingCompany && (
                                    <LoaderIcon className="mr-2 size-4 animate-spin" />
                                )}
                                Save
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            {/* ── Delete company confirm ─────────────────────────────── */}
            <PhraseConfirmDialog
                open={deleteCompany !== null}
                onOpenChange={(next) => {
                    if (!next) setDeleteCompany(null)
                }}
                title="Delete Company"
                description={
                    deleteCompany
                        ? `This removes "${deleteCompany.name}" from the registry. Questions tagged with it keep existing but their company is cleared. This action cannot be undone.`
                        : ""
                }
                confirmLabel="Remove"
                onConfirm={() => void confirmDeleteCompany()}
            />
        </>
    )
}

export default TopicsView
