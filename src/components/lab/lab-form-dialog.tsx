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
import { ImagePickerField } from "@/components/shared/image-picker-field"
import { AddLabSchema } from "@/schemas/lab-schema"
import { addlab, updatelab } from "@/actions/lab"

interface LabFormDialogProps {
    mode: "create" | "edit"
    lab?: { id: string; title: string; logo: string | null; status: string; labType: string }
}

/**
 * Create / edit dialog for labs — title, logo (ImageKit upload / URL paste),
 * status (active/inactive) and type (Code only / Code + MCQ).
 * Talks to the addlab / updatelab server actions.
 */
export function LabFormDialog({ mode, lab }: LabFormDialogProps) {
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const [error, setError] = useState<string | undefined>("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [, startTransition] = useTransition()

    const isEdit = mode === "edit" && !!lab

    // Restrict the free-form row strings to the schema unions.
    const status = lab?.status === "inactive" ? "inactive" : "active"
    const labType = lab?.labType === "code-mcq" ? "code-mcq" : "code"

    // Zod v4 ".default()" makes the schema's input and output types differ:
    // field values use the INPUT shape, while the submit handler receives
    // the resolved OUTPUT shape.
    type LabFormInput = z.input<typeof AddLabSchema>
    type LabFormOutput = z.output<typeof AddLabSchema>

    const form = useForm<LabFormInput, any, LabFormOutput>({
        resolver: zodResolver(AddLabSchema),
        defaultValues: {
            title: lab?.title ?? "",
            logo: lab?.logo ?? "",
            status,
            labType,
        },
    })

    const openChangeHandler = (next: boolean) => {
        setOpen(next)
        if (next) {
            setError("")
            form.reset({
                title: lab?.title ?? "",
                logo: lab?.logo ?? "",
                status,
                labType,
            })
        }
    }

    const handleSubmit = (values: LabFormOutput) => {
        setError("")
        setIsSubmitting(true)

        const request = isEdit
            ? updatelab({ id: lab!.id, ...values })
            : addlab(values)

        request
            .then(async (data) => {
                if (data.error) {
                    setError(data.error)
                    return
                }
                toast.success(data.success ?? (isEdit ? "Lab updated!" : "Lab created!"))
                setOpen(false)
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
                        aria-label={`Edit lab ${lab!.title}`}
                    >
                        <Pencil className="size-5 text-primary" />
                    </Button>
                ) : (
                    <Button className="gap-2">
                        <Plus className="size-4" /> New Lab
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent aria-describedby={undefined} className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {isEdit ? "Edit Lab" : "New Lab"}
                    </DialogTitle>
                    <DialogDescription>
                        {isEdit
                            ? "Update this lab's details. Changes apply immediately."
                            : "Create a lab container, then enroll students and add questions from lab-type question groups."}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-5">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Lab Title</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder="e.g. Amazon Interview Prep 2025"
                                            disabled={isSubmitting}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="logo"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Logo Image</FormLabel>
                                    <FormControl>
                                        <ImagePickerField
                                            value={field.value ?? ""}
                                            onChange={field.onChange}
                                            disabled={isSubmitting}
                                            category="labs"
                                            label={form.getValues("title") || "lab logo"}
                                            ariaLabel="Lab logo"
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        Upload a file or paste an image URL — uploads are
                                        stored under ImageKit /atomcode/labs/.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField
                                control={form.control}
                                name="status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Status</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            value={field.value}
                                            disabled={isSubmitting}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select status" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="active">Active</SelectItem>
                                                <SelectItem value="inactive">Inactive</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormDescription>
                                            Inactive labs are hidden from students but stay visible here.
                                        </FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="labType"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Type</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            value={field.value}
                                            disabled={isSubmitting}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="code">Code only</SelectItem>
                                                <SelectItem value="code-mcq">Code + MCQ</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormDescription>
                                            Code + MCQ labs also expose an MCQ questions section.
                                        </FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {error && (
                            <p className="text-sm text-destructive" role="alert">
                                {error}
                            </p>
                        )}

                        <Button type="submit" disabled={isSubmitting} className="w-full">
                            {isSubmitting && (
                                <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {isEdit ? "Save Changes" : "Create Lab"}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

export default LabFormDialog
