"use client"

import { Button } from '@/components/ui/button'
import { Users } from 'lucide-react'
import { useRouter } from 'next/navigation'
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"

type qdata = {
    lid: string,
    qid: string,
    /** Section base — "/admin" (default), "/staff" etc. for the mirror pages. */
    basePath?: string
}

/**
 * Drill-down action for the lab performance table — navigates to the
 * per-student results page for one lab question (mirrors MAView).
 */
const LPView = ({ qdata }: { qdata: qdata }) => {
    const router = useRouter()
    const basePath = qdata.basePath ?? '/admin'
    return (
        <>
            <TooltipProvider>
                <Tooltip >
                    <TooltipTrigger asChild>
                        <Button variant='outline' size='icon' className="border-orange-500 bg-transparent hover:bg-orange-700/10" onClick={() => { router.push(`${basePath}/labs/${qdata.lid}/performance/${qdata.qid}`) }}>
                            <Users className="size-5 bg-transparent text-orange-500" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side='top' className='bg-orange-500'>
                        <p className='z-50'>Students</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </>
    )
}

export default LPView
