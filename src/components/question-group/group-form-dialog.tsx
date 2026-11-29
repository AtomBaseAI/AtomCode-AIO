"use client"

import * as z from "zod"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { LoaderIcon, Pencil, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    AddQuestionGroupSchema,
} from "@/schemas/question-group-schema"

interface GroupFormDialogProps {
    mode: "create" | "edit"
    group?: { id: string; title: string; type: string }
}

/**
 * Create / edit dialog for question groups.
 * Talks to /api/question-groups (POST) and /api/question-groups/[id] (PATCH).
 */
export function GroupFormDialog({ mode, group }: GroupFormDialogProps) {
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const [error, setError] = useState<string | undefined>("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [, startTransition] = useTransition()

    const isEdit = mode === "edit" && !!group

    // Restrict the free-form row string to the schema's course/lab union
    // (falls back to "course" for unexpected values).
    const groupType: z.infer<typeof AddQuestionGroupSchema>["type"] =
        group?.type === "lab" ? "lab" : "course"

    // Zod v4 ".default()" makes the schema's input and output types differ:
    // field values use the INPUT shape ("type" optional), while the submit
    // handler receives the resolved OUTPUT shape ("type" always present).
    type GroupFormInput = z.input<typeof AddQuestionGroupSchema>
    type GroupFormOutput = z.output<typeof AddQuestionGroupSchema>

    const form = useForm<GroupFormInput, any, GroupFormOutput>({
        resolver: zodResolver(AddQuestionGroupSchema),
        defaultValues: {
            title: group?.title ?? "",
            type: groupType,
        },
    })

    const openChangeHandler = (next: boolean) => {
        setOpen(next)
        if (next) {
            setError("")
            form.reset({
                title: group?.title ?? "",
                type: groupType,
            })
        }
    }

    const handleSubmit = (values: GroupFormOutput) => {
        setError("")
        setIsSubmitting(true)

        const request = isEdit
            ? fetch(`/api/question-groups/${group!.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                      title: values.title,
                      type: values.type,
                  }),
              })
            : fetch("/api/question-groups", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                      title: values.title,
                      type: values.type,
                  }),
              })

        request
            .then(async (res) => {
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    setError(data?.error ?? "Something went wrong!")
                    return
                }
                toast.success(
                    isEdit ? "Question group updated!" : "Question group created!"
                )
                setOpen(false)
                form.reset({ title: "", type: "course" })
                startTransition(() => router.refresh())
            })
            .catch(() => setError("Network error — please try again."))
            .finally(() => setIsSubmitting(false))
    }

    return (
        <Dialog open={open} onOpenChange={openChangeHandler}>
            <DialogTrigger asChild>
                {isEdit ? (
                    <Button
                        variant="outline"
                        size="icon"
                        className="border-primary bg-transparent hover:bg-purple-700/10"
                        aria-label={`Edit group ${group!.title}`}
                    >
                        <Pencil className="size-5 text-primary" />
                    </Button>
                ) : (
                    <Button className="gap-2">
                        <Plus className="size-4" /> New Group
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent aria-describedby={undefined} className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>
                        {isEdit ? "Edit Question Group" : "New Question Group"}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        {isEdit
                            ? "Update the question group details"
                            : "Create a new question group"}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form
                        onSubmit={form.handleSubmit(handleSubmit)}
                        className="grid gap-4"
                    >
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Title *</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            disabled={isSubmitting}
                                            placeholder="e.g. Loops & Iterations"
                                            type="text"
                                            autoComplete="off"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Type *</FormLabel>
                                    <Select
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                        disabled={isSubmitting}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select a type" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="course">
                                                Course
                                            </SelectItem>
                                            <SelectItem value="lab">
                                                Lab
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    <FormDescription>
                                        Course — plain practice question bank.
                                        Lab — manage companies on the group's
                                        Topics page; its questions carry
                                        company, frequency and acceptance-rate
                                        metadata.
                                    </FormDescription>
                                </FormItem>
                            )}
                        />
                        {error && (
                            <p className="text-sm text-destructive" role="alert">
                                {error}
                            </p>
                        )}
                        <div className="flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setOpen(false)}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting} className="gap-2">
                                {isSubmitting && (
                                    <LoaderIcon className="size-4 animate-spin" />
                                )}
                                {isEdit ? "Save Changes" : "Create Group"}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

export default GroupFormDialog
