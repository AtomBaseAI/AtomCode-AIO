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
import { removelabquestion } from '@/actions/lab'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

/** Local schema for the hidden qid / lid payload (same shape as the module
 *  delete schema, but lab-scoped — defined inline to keep this file
 *  independent of the module schema module). */
const RemoveLabQuestionSchema = z.object({
    qid: z.string(),
    lid: z.string(),
})

/**
 * Row-level "Unassign" action for the lab code-questions table.
 *
 * This only detaches the question from the lab (many-to-many disconnect):
 * the question itself stays in its question-group bank and can be re-added
 * later, so it is intentionally NOT styled/worded as a destructive delete.
 */
const RemoveLabQuestion = ({ qid, lid }: { qid: string, lid: string }) => {

    const form = useForm<z.infer<typeof RemoveLabQuestionSchema>>({
        resolver: zodResolver(RemoveLabQuestionSchema),
        defaultValues: {
            qid: qid,
            lid: lid
        }
    })

    const router = useRouter()
    const [isLoading, startTransition] = useTransition()
    const [open, setOpen] = useState(false)
    const handleSubmit = (values: z.infer<typeof RemoveLabQuestionSchema>) => {
        startTransition(() => {
            removelabquestion(values.qid, values.lid)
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
                .catch(() => toast.error("Something went wrong!"));
        })
    }
    return (
        <>

            <Dialog open={open} onOpenChange={(o) => setOpen(o)} >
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
                        <DialogTitle>Unassign Question from Lab</DialogTitle>
                    </DialogHeader>
                    <DialogDescription>
                        This will unassign the question from this lab. The question
                        itself stays in its question-group bank and can be assigned
                        back at any time.
                    </DialogDescription>
                    <div className="grid gap-6">
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(handleSubmit)}>
                                <div className="grid gap-2">
                                    <div className="grid gap-1">
                                        <FormField
                                            control={form.control}
                                            name="qid"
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
        </>
    )
}

export default RemoveLabQuestion
