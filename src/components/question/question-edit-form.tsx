"use client"
import {
    Dialog,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Pencil, Code2, FileText, LoaderIcon, Tags } from "lucide-react"
import { useEffect, useMemo, useState, useTransition } from "react"
import type { ReactNode } from "react"
import {
    TopicCombobox,
    useGroupTopics,
} from "@/components/question/topic-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import * as z from "zod"
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage
} from "@/components/ui/form"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useForm, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { FormError } from "@/components/auth/form-error"
import { FormSuccess } from "@/components/auth/form-success"
import { QuestionUpdateSchema } from "@/schemas/question-schema"
import { Textarea } from "@/components/ui/textarea"
import { updatequestion } from "@/actions/question"
import { CompanySelect } from "@/components/question/company-select"
import ImagePickerField from "@/components/shared/image-picker-field"
import CodeEditorField from "@/components/code/code-editor-field"
import {
    QuestionDialogShell,
    QuestionFormSection,
    TestCaseCard,
} from "@/components/question/question-form-layout"
import { toast } from "sonner"
import { BadgeCheck } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"

interface EditQuestionFormProps {
    question: z.infer<typeof QuestionUpdateSchema>
    groups?: { id: string; title: string }[]
    /** Owning group's type ("course" | "lab") — derives the question type. */
    groupType?: string
    /** Company registry of the owning (lab) group. */
    companies?: { id: string; name: string }[]
    /** Custom trigger element (defaults to the pencil "Edit" button). */
    trigger?: ReactNode
    /** Controlled open state — when provided the dialog is fully
     *  controlled and no internal trigger is rendered. */
    open?: boolean
    onOpenChange?: (open: boolean) => void
}

const LANG_LABELS: Record<string, string> = {
    c: "C",
    cpp: "C++",
    java: "Java",
    python: "Python",
    sql: "SQL (SQLite)",
    javascript: "JavaScript",
    typescript: "TypeScript",
    ruby: "Ruby",
}

const EditQuestionForm = ({
    question,
    groups = [],
    trigger,
    open: controlledOpen,
    onOpenChange,
    groupType,
    companies,
}: EditQuestionFormProps) => {

    // The question type is DERIVED from the owning group's type —
    // course group → practice question, lab group → lab question.
    const initialGroupType = groupType ?? (question.questionType === "lab" ? "lab" : "course")

    const form = useForm<z.infer<typeof QuestionUpdateSchema>>({
        resolver: zodResolver(QuestionUpdateSchema) as unknown as Resolver<
            z.infer<typeof QuestionUpdateSchema>
        >,
        defaultValues: {
            id: question.id,
            title: question.title,
            description: question.description,
            sampleinput1: question.sampleinput1,
            sampleinput2: question.sampleinput2,
            sampleoutput1: question.sampleoutput1,
            sampleoutput2: question.sampleoutput2,
            input1: question.input1,
            input2: question.input2,
            input3: question.input3,
            output1: question.output1,
            output2: question.output2,
            output3: question.output3,
            sourcecode: question.sourcecode,
            referenceimg: question.referenceimg || '',
            maxscore: question.maxscore,
            difficulty: question.difficulty,
            lang: question.lang,
            topic: question.topic,
            subtopic: question.subtopic,
            inputconstrains: question.inputconstrains,
            blacklist: question.blacklist,
            whitelist: question.whitelist,
            questionGroupId: question.questionGroupId || '',
            // Type is DERIVED from the owning group — never chosen manually.
            questionType: initialGroupType === "lab" ? "lab" : "practice",
            company: question.company || '',
            frequency: question.frequency || '',
            acceptanceRate: question.acceptanceRate ?? undefined,
            headerCode: question.headerCode || '',
            tags: question.tags || ''
        }
    })
    const { reset } = form;
    const selectedLang = form.watch("lang");
    // Active group type / company registry — follows the selected question
    // group and drives the lab-metadata block below.
    const [activeGroupType, setActiveGroupType] = useState(initialGroupType)
    const [activeCompanies, setActiveCompanies] = useState<
        { id: string; name: string }[]
    >(companies ?? [])
    const isLabGroup = activeGroupType === "lab"
    // SQL header code panel — show/hide toggle; auto-open when the question
    // already carries setup code.
    const [showHeaderCode, setShowHeaderCode] = useState(
        Boolean(question.headerCode)
    );

    // Topic / sub topic options come from the question's group topic
    // registry (default "general" is always offered). Ungrouped questions
    // fall back to ["general"] + their current values.
    const { topics: groupTopics, loading: topicsLoading } = useGroupTopics(
        question.questionGroupId
    );
    const watchedTopic = form.watch("topic");
    const watchedSubtopic = form.watch("subtopic");

    const topicOptions = useMemo(() => {
        const names = groupTopics.map((t) => t.name);
        const current = (watchedTopic ?? "").trim();
        if (current && !names.some((n) => n.toLowerCase() === current.toLowerCase())) {
            names.push(current);
        }
        return names.length > 0 ? names : ["general"];
    }, [groupTopics, watchedTopic]);

    const subTopicOptions = useMemo(() => {
        const parent = groupTopics.find(
            (t) => t.name.toLowerCase() === (watchedTopic ?? "").toLowerCase()
        );
        const names = parent
            ? parent.subtopics.map((s) => s.name)
            : ["general"];
        const current = (watchedSubtopic ?? "").trim();
        if (current && !names.some((n) => n.toLowerCase() === current.toLowerCase())) {
            names.push(current);
        }
        return names.length > 0 ? names : ["general"];
    }, [groupTopics, watchedTopic, watchedSubtopic]);

    const handleTopicChange = (name: string) => {
        form.setValue("topic", name);
        // Keep the pair consistent — fall back to the default sub topic.
        const parent = groupTopics.find(
            (t) => t.name.toLowerCase() === name.toLowerCase()
        );
        const subs = parent
            ? parent.subtopics.map((s) => s.name)
            : ["general"];
        const current = form.getValues("subtopic");
        if (!current || !subs.includes(current)) {
            form.setValue("subtopic", "general");
        }
    };

    // "Mark as tested" edit-panel override — declared here so the reset
    // effect below can clear it whenever the question prop changes.
    const [markTested, setMarkTested] = useState(false);

    // Update form values when `question` prop changes
    useEffect(() => {
        reset({
            id: question.id,
            title: question.title,
            description: question.description,
            sampleinput1: question.sampleinput1,
            sampleinput2: question.sampleinput2,
            sampleoutput1: question.sampleoutput1,
            sampleoutput2: question.sampleoutput2,
            input1: question.input1,
            input2: question.input2,
            input3: question.input3,
            output1: question.output1,
            output2: question.output2,
            output3: question.output3,
            sourcecode: question.sourcecode,
            referenceimg: question.referenceimg || '',
            maxscore: question.maxscore,
            difficulty: question.difficulty,
            lang: question.lang,
            topic: question.topic,
            subtopic: question.subtopic,
            inputconstrains: question.inputconstrains,
            blacklist: question.blacklist,
            whitelist: question.whitelist,
            questionGroupId: question.questionGroupId || '',
            questionType: initialGroupType === "lab" ? "lab" : "practice",
            company: question.company || '',
            frequency: question.frequency || '',
            acceptanceRate: question.acceptanceRate ?? undefined,
            headerCode: question.headerCode || '',
            tags: question.tags || ''
        });
        setMarkTested(false);
        setShowHeaderCode(Boolean(question.headerCode));
    }, [question, reset]);

    // Track the owning group: when the question is moved to another group
    // via the group select, fetch that group's type + company registry;
    // when the selection is back on the original group, re-sync with the
    // props (also covers the dialog reset above).
    const watchedGroupId = form.watch("questionGroupId")
    useEffect(() => {
        if (!watchedGroupId) return
        if (watchedGroupId === question.questionGroupId) {
            setActiveGroupType(
                groupType ?? (question.questionType === "lab" ? "lab" : "course")
            )
            setActiveCompanies(companies ?? [])
            return
        }
        let cancelled = false
        fetch(`/api/question-groups/${watchedGroupId}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (cancelled || !data) return
                setActiveGroupType(data.group?.type ?? "course")
                setActiveCompanies(data.group?.companies ?? [])
            })
            .catch(() => {
                if (!cancelled) {
                    setActiveGroupType("course")
                    setActiveCompanies([])
                }
            })
        return () => {
            cancelled = true
        }
    }, [watchedGroupId, question.questionGroupId, question.questionType, groupType, companies])

    // The (hidden) questionType value always mirrors the derived group type.
    useEffect(() => {
        form.setValue("questionType", isLabGroup ? "lab" : "practice")
    }, [isLabGroup, form])
    const [internalOpen, setInternalOpen] = useState(false)
    const isControlled = controlledOpen !== undefined
    const open = isControlled ? controlledOpen : internalOpen
    const setOpen = (next: boolean) => {
        if (isControlled) {
            onOpenChange?.(next)
        } else {
            setInternalOpen(next)
        }
    }
    const [isLoading, startTransition] = useTransition()
    // Live title — used for a descriptive, searchable ImageKit file name.
    const watchedTitle = form.watch("title")
    const [error, setError] = useState<string | undefined>("")
    const [success, setSuccess] = useState<string | undefined>("")
    const handleSubmit = (values: z.infer<typeof QuestionUpdateSchema>) => {
        setError("")
        setSuccess("")
        // Group is required — the value is a real group id (no "none"
        // sentinel anymore).
        // Force the derived type; course groups never carry lab metadata.
        const payload = {
            ...values,
            questionGroupId: values.questionGroupId,
            questionType: (isLabGroup ? "lab" : "practice") as "lab" | "practice",
            ...(isLabGroup
                ? {}
                : { company: null, frequency: null, acceptanceRate: null }),
            markTested,
        }
        startTransition(() => {
            updatequestion(payload)
                .then((data) => {
                    // setError(data.error)
                    // setSuccess(data.success)
                    if (data.success) {
                        form.reset()
                        setOpen(false)
                        setMarkTested(false)
                        toast.success(
                            markTested
                                ? "Question updated — marked as tested."
                                : "Question updated — testcase status reset (run tests or mark as tested)."
                        )
                    }
                })
                .catch(() => toast.error("Something went wrong!"));
        })
    }

    /** Compact input/output pair inside a test-case card (edit form has no judge run). */
    const testCaseRow = (
        inputName: "input1" | "input2" | "input3" | "sampleinput1" | "sampleinput2",
        outputName: "output1" | "output2" | "output3" | "sampleoutput1" | "sampleoutput2",
        label: string,
        muted = false,
    ) => (
        <TestCaseCard label={label} muted={muted}>
            <div className="grid gap-2 sm:grid-cols-2">
                <FormField
                    control={form.control}
                    name={inputName}
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel className="text-[11px] font-medium text-muted-foreground">Input</FormLabel>
                            <FormControl>
                                <Textarea
                                    disabled={isLoading}
                                    placeholder="stdin passed to the program"
                                    className="min-h-[64px] resize-y"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name={outputName}
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel className="text-[11px] font-medium text-muted-foreground">Expected output</FormLabel>
                            <FormControl>
                                <Textarea
                                    disabled={isLoading}
                                    placeholder="exact stdout to match"
                                    className="min-h-[64px] resize-y"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
        </TestCaseCard>
    )

    return (
        <>
            <Dialog open={open} onOpenChange={setOpen}>
                {isControlled ? null : (
                    <DialogTrigger asChild>
                        {trigger ?? (
                            <Button variant='outline' size='icon' className="border-primary bg-transparent hover:bg-purple-700/10 flex w-auto p-1 gap-1 text-primary justify-center items-center pr-3">
                                <Pencil className="size-5 bg-transparent text-primary" /> Edit
                            </Button>
                        )}
                    </DialogTrigger>
                )}
                <QuestionDialogShell
                    title="Edit Question"
                    footer={
                        <>
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                                <FormError message={error} />
                                <FormSuccess message={success} />
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-2">
                                <div className="flex items-center gap-2 rounded-lg border border-dashed px-3 py-1.5">
                                    <BadgeCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                                    <Label
                                        htmlFor="mark-tested-toggle"
                                        className="cursor-pointer text-xs font-medium text-muted-foreground"
                                    >
                                        Mark as tested
                                    </Label>
                                    <Switch
                                        id="mark-tested-toggle"
                                        checked={markTested}
                                        onCheckedChange={setMarkTested}
                                        aria-label="Mark as tested"
                                    />
                                </div>
                                <Button type="button" disabled={isLoading} onClick={form.handleSubmit(handleSubmit)}>
                                    {isLoading && (
                                        <LoaderIcon className="mr-2 size-4 animate-spin" />
                                    )}
                                    Update Question
                                </Button>
                            </div>
                        </>
                    }
                >
                    <Form {...form}>
                        <form onSubmit={(e) => e.preventDefault()}>
                            {/* ── Section 1: Question details ─────────────────────────── */}
                            <QuestionFormSection
                                icon={<FileText className="size-4" />}
                                title="Question details"
                                description="What the student will see."
                            >
                                <div className="space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="title"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Question Title</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        {...field}
                                                        disabled={isLoading}
                                                        placeholder="Question"
                                                        type="text"
                                                        autoComplete='false'
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="description"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Description</FormLabel>
                                                <FormControl>
                                                    <Textarea
                                                        disabled={isLoading}
                                                        placeholder="Question Description"
                                                        className="min-h-[90px] resize-y"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        <FormField
                                            control={form.control}
                                            name="difficulty"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Difficulty</FormLabel>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoading}>
                                                        <FormControl>
                                                            <SelectTrigger className="w-full">
                                                                <SelectValue placeholder="Select Difficulty" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            <SelectItem value="easy">Easy</SelectItem>
                                                            <SelectItem value="medium">Medium</SelectItem>
                                                            <SelectItem value="hard">Hard</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="lang"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Language</FormLabel>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoading}>
                                                        <FormControl>
                                                            <SelectTrigger className="w-full">
                                                                <SelectValue placeholder="Select Language" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            <SelectItem value="java">Java</SelectItem>
                                                            <SelectItem value="cpp">C++</SelectItem>
                                                            <SelectItem value="c">C</SelectItem>
                                                            <SelectItem value="python">Python</SelectItem>
                                                            <SelectItem value="sql">SQL (SQLite)</SelectItem>
                                                            <SelectItem value="javascript">JavaScript</SelectItem>
                                                            <SelectItem value="typescript">TypeScript</SelectItem>
                                                            <SelectItem value="ruby">Ruby</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="referenceimg"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Reference Image</FormLabel>
                                                    <FormControl>
                                                        <ImagePickerField
                                                            value={field.value ?? ""}
                                                            onChange={(url) =>
                                                                form.setValue(
                                                                    "referenceimg",
                                                                    url,
                                                                    { shouldValidate: true }
                                                                )
                                                            }
                                                            disabled={isLoading}
                                                            category="code-questions"
                                                            label={
                                                                watchedTitle ||
                                                                undefined
                                                            }
                                                            groupId={question.questionGroupId}
                                                            entityId={question.id}
                                                            ariaLabel="Reference image"
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                    <FormDescription>
                                                        Optional diagram — upload to
                                                        ImageKit or paste a URL.
                                                    </FormDescription>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="tags"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Tags</FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            {...field}
                                                            value={field.value ?? ""}
                                                            disabled={isLoading}
                                                            placeholder="e.g. sql, joins (comma separated)"
                                                            type="text"
                                                            autoComplete='false'
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    {/* Lab-question metadata — only when the owning group is a lab group */}
                                    {isLabGroup && (
                                        <div className="grid gap-4 rounded-lg border border-dashed border-purple-400/50 bg-purple-500/5 p-4 sm:grid-cols-3">
                                            <FormField
                                                control={form.control}
                                                name="company"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Company Name</FormLabel>
                                                        <FormControl>
                                                            <CompanySelect
                                                                companies={activeCompanies}
                                                                value={field.value ?? ""}
                                                                onChange={(name) =>
                                                                    form.setValue("company", name, { shouldValidate: true })
                                                                }
                                                                disabled={isLoading}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name="frequency"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Frequency</FormLabel>
                                                        <FormControl>
                                                            <Input
                                                                {...field}
                                                                value={field.value ?? ""}
                                                                disabled={isLoading}
                                                                placeholder="e.g. Asked often / 3x this year"
                                                                type="text"
                                                                autoComplete='false'
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name="acceptanceRate"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Acceptance Rate (%)</FormLabel>
                                                        <FormControl>
                                                            <Input
                                                                value={field.value ?? ""}
                                                                onChange={(e) => {
                                                                    const raw = e.target.value;
                                                                    form.setValue(
                                                                        "acceptanceRate",
                                                                        raw === "" ? undefined : Number(raw),
                                                                        { shouldValidate: true }
                                                                    );
                                                                }}
                                                                disabled={isLoading}
                                                                placeholder="e.g. 42"
                                                                type="number"
                                                                min={0}
                                                                max={100}
                                                                step="0.1"
                                                                autoComplete='false'
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                    )}
                                </div>
                            </QuestionFormSection>

                            {/* ── Section 2: Solution & test cases ────────────────────── */}
                            <QuestionFormSection
                                icon={<Code2 className="size-4" />}
                                title="Solution & test cases"
                                description="Server code runs against every test case and sample."
                            >
                                <div className="grid items-stretch gap-4 lg:grid-cols-2">
                                    <div className="flex h-full flex-col gap-3">
                                        {/* SQL header code — optional setup statements
                                            executed BEFORE the student's query. */}
                                        {selectedLang === "sql" && (
                                            <div className="rounded-lg border border-dashed border-sky-500/50">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowHeaderCode((s) => !s)}
                                                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-medium"
                                                    aria-expanded={showHeaderCode}
                                                >
                                                    <span className="flex items-center gap-2">
                                                        Header Code (SQL)
                                                        <span className="rounded-full border bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                            optional — runs before user code
                                                        </span>
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {showHeaderCode ? "Hide" : "Show"}
                                                    </span>
                                                </button>
                                                {showHeaderCode && (
                                                    <div className="px-3 pb-3">
                                                        <FormField
                                                            control={form.control}
                                                            name="headerCode"
                                                            render={({ field }) => (
                                                                <FormItem>
                                                                    <FormControl>
                                                                        <CodeEditorField
                                                                            value={field.value ?? ""}
                                                                            onChange={field.onChange}
                                                                            lang="sql"
                                                                            disabled={isLoading}
                                                                            placeholder="< e.g. CREATE TABLE employee (id INT, name TEXT); >"
                                                                            className="min-h-[140px]"
                                                                        />
                                                                    </FormControl>
                                                                    <p className="pt-1 text-[11px] text-muted-foreground">
                                                                        Setup SQL sent with the user&apos;s code at judge time —
                                                                        executed first, then the user code.
                                                                    </p>
                                                                    <FormMessage />
                                                                </FormItem>
                                                            )}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        <FormField
                                            control={form.control}
                                            name="sourcecode"
                                            render={({ field }) => (
                                                <FormItem className="flex h-full flex-col">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <FormLabel>Server Code</FormLabel>
                                                        {selectedLang ? (
                                                            <span className="rounded-full border bg-muted px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                                {LANG_LABELS[selectedLang] ?? selectedLang}
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] text-muted-foreground">
                                                                pick a language to enable highlighting
                                                            </span>
                                                        )}
                                                    </div>
                                                    <FormControl>
                                                        <CodeEditorField
                                                            value={field.value ?? ""}
                                                            onChange={field.onChange}
                                                            lang={selectedLang}
                                                            disabled={isLoading}
                                                            placeholder={selectedLang
                                                                ? `< ${selectedLang} server code >`
                                                                : "< Code > — select a Language above for syntax highlighting"}
                                                            className="min-h-[420px] flex-1"
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        {testCaseRow("input1", "output1", "Test Case 1")}
                                        {testCaseRow("input2", "output2", "Test Case 2")}
                                        {testCaseRow("input3", "output3", "Test Case 3")}
                                        <div className="flex items-center gap-2 pt-1">
                                            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                Samples
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">
                                                visible to students as examples
                                            </span>
                                        </div>
                                        {testCaseRow("sampleinput1", "sampleoutput1", "Sample 1", true)}
                                        {testCaseRow("sampleinput2", "sampleoutput2", "Sample 2", true)}
                                    </div>
                                </div>
                            </QuestionFormSection>

                            {/* ── Section 3: Categorization & constraints ─────────────── */}
                            <QuestionFormSection
                                icon={<Tags className="size-4" />}
                                title="Categorization & constraints"
                                description="Optional metadata for filtering and safe code execution."
                            >
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <FormField
                                        control={form.control}
                                        name="questionGroupId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Question Group</FormLabel>
                                                <Select
                                                    onValueChange={field.onChange}
                                                    value={field.value ?? ''}
                                                    disabled={isLoading || groups.length === 0}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger className="w-full">
                                                            <SelectValue placeholder={groups.length ? "Select a group (required)" : "No groups created yet"} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {groups.map((g) => (
                                                            <SelectItem key={g.id} value={g.id}>
                                                                {g.title}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <p className="text-xs text-muted-foreground">
                                                    Every question must belong to a group bank — deleting a group deletes its questions.
                                                </p>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="topic"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Topic</FormLabel>
                                                <FormControl>
                                                    <TopicCombobox
                                                        options={topicOptions}
                                                        value={field.value ?? ""}
                                                        onChange={handleTopicChange}
                                                        disabled={isLoading}
                                                        placeholder="Select topic"
                                                        searchPlaceholder="Search topic…"
                                                        emptyText="No topic found."
                                                        loading={topicsLoading}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="subtopic"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Sub Topic</FormLabel>
                                                <FormControl>
                                                    <TopicCombobox
                                                        options={subTopicOptions}
                                                        value={field.value ?? ""}
                                                        onChange={(name) => form.setValue("subtopic", name)}
                                                        disabled={isLoading}
                                                        placeholder="Select sub topic"
                                                        searchPlaceholder="Search sub topic…"
                                                        emptyText="No sub topic found."
                                                        loading={topicsLoading}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="maxscore"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Maximum Score</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        {...field}
                                                        disabled={true}
                                                        placeholder="10"
                                                        type="text"
                                                        autoComplete='false'
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <div className="grid gap-4 lg:grid-cols-3">
                                    <FormField
                                        control={form.control}
                                        name="inputconstrains"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Input Constraints</FormLabel>
                                                <FormControl>
                                                    <Textarea
                                                        disabled={isLoading}
                                                        placeholder="(optional)"
                                                        className="min-h-[64px] resize-y"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="blacklist"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Blacklist</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        {...field}
                                                        disabled={isLoading}
                                                        placeholder="use ',' between keywords (optional)"
                                                        type="text"
                                                        autoComplete='false'
                                                        className="bg-red-600/10"
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="whitelist"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Whitelist</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        {...field}
                                                        disabled={isLoading}
                                                        placeholder="use ',' between keywords (optional)"
                                                        type="text"
                                                        autoComplete='false'
                                                        className="bg-green-600/10"
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </QuestionFormSection>
                        </form>
                    </Form>
                </QuestionDialogShell>
            </Dialog>
        </>
    )
}

export default EditQuestionForm
