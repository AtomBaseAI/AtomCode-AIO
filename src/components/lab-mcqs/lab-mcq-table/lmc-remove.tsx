"use client"

import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Link2Off, LoaderIcon } from 'lucide-react'
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormMessage
} from "@/components/ui/form"

import { useForm } from "react-hook-form"
import { Input } from "@/components/ui/input"
import { zodResolver } from '@hookform/resolvers/zod'
import { useState, useTransition } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { removelabmcq } from '@/actions/lab'
import { toast } from 'sonner'

/**
 * Local schema for the unassign dialog — the hidden fields carry the MCQ id
 * and the lab id resolved from the route.
 */
const RemoveLabMcqSchema = z.object({
    mcqId: z.string().min(1, { message: "MCQ id is required" }),
    lid: z.string().min(1, { message: "Lab id is required" }),
})

/**
 * Row-level "Remove" action for the lab MCQ questions table.
 *
 * Detaches the MCQ from the lab (removes the many-to-many join row) —
 * the MCQ itself stays in its question-group bank and can be re-added
 * later, and remains attached to any other labs it serves, so it is
 * intentionally NOT styled/worded as a destructive delete.
 */
const RemoveLabMcq = ({ mcqId }: { mcqId: string }) => {
    // The lab id comes from the route (/admin/labs/[lid]/mcq-questions)
    // — MCQ rows no longer carry a lab FK (many-to-many attachments).
    const { lid } = useParams() as { lid: string }

    const form = useForm<z.infer<typeof RemoveLabMcqSchema>>({
        resolver: zodResolver(RemoveLabMcqSchema),
        defaultValues: {
            mcqId: mcqId,
            lid: lid
        }
    })

    const router = useRouter()
    const [isLoading, startTransition] = useTransition()
    const [open, setOpen] = useState(false)

    const handleSubmit = (values: z.infer<typeof RemoveLabMcqSchema>) => {
        startTransition(() => {
            removelabmcq(values.mcqId, values.lid)
                .then((data) => {
                    if (data.error) {
                        toast.error(data.error)
                    }
                    if (data.success) {
                        form.reset()
                        setOpen(false)
                        toast.success(data.success)
                        router.refresh()
                    }
                })
                .catch(() => toast.error("Something went wrong!"))
        })
    }

    return (
        <Dialog open={open} onOpenChange={(o) => setOpen(o)}>
            <DialogTrigger asChild>
                <Button
                    variant='outline'
                    size='icon'
                    title="Unassign from lab"
                    className="border-amber-500/70 bg-transparent hover:bg-amber-500/15"
                >
                    <Link2Off className="size-5 bg-transparent text-amber-500" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Unassign MCQ from Lab</DialogTitle>
                </DialogHeader>
                <DialogDescription>
                    This will unassign the MCQ from this lab. The MCQ itself
                    stays in its question-group bank and can be assigned back
                    at any time.
                </DialogDescription>
                <div className="grid gap-6">
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleSubmit)}>
                            <div className="grid gap-2">
                                <div className="grid gap-1">
                                    <FormField
                                        control={form.control}
                                        name="mcqId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        {...field}
                                                        type="hidden"
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="grid gap-1">
                                    <FormField
                                        control={form.control}
                                        name="lid"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        {...field}
                                                        type="hidden"
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <span className='grid w-full grid-cols-2 gap-2'>
                                    <DialogClose asChild>
                                        <Button variant='outline' className='w-full'>
                                            Cancel
                                        </Button>
                                    </DialogClose>
                                    <Button disabled={isLoading} className='w-full'>
                                        {isLoading && (
                                            <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                                        )}
                                        Unassign
                                    </Button>
                                </span>
                            </div>
                        </form>
                    </Form>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default RemoveLabMcq
