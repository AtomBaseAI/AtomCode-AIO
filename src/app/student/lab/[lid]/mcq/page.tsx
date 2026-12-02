import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { CircleSlash, Puzzle } from 'lucide-react';
import Link from 'next/link';
import { auth } from '@/auth';
import { getStudentLabMcqs } from '@/data/student/labs';
import LabMcqView from '@/components/student-role/labs/lab-mcq-view';

const getSessionUserID = async () => {
  const session = await auth();
  return session?.user?.id
}

/** Full-screen state card — same pattern as the practice error screens. */
function LabMcqState({ title, description, backHref }: { title: string; description: string; backHref: string }) {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-4">
      <div className="shadow-lg rounded-md overflow-hidden w-[20rem] border hover:border-red-500">
        <div className="py-5 px-6 sm:px-8 flex flex-col justify-center items-center gap-4">
          <CircleSlash className="h-10 w-10 text-red-400" />
          {title}
          <p className="text-center text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <Link href={backHref} className="w-[20rem] bg-primary hover:bg-primary/80 h-9 rounded-md text-white font-semibold flex justify-center items-center">
        Back to Lab
      </Link>
    </div>
  )
}

/**
 * Lab MCQ sitting page — one-shot: once the lab's MCQ rows exist the page
 * renders the submitted state (score locked) instead of the solver.
 */
const LabMcqSession = async ({ params }: { params: Promise<{ lid: string }> }) => {
  const { lid } = await params
  const uid = await getSessionUserID()

  if (uid === null || uid === undefined) {
    return <LabMcqState title="Session Expired !" description="Please sign in again to continue." backHref="/student/dashboard" />
  }

  const sessionData = await getStudentLabMcqs(lid, uid)
  if (!sessionData) {
    return <LabMcqState title="Lab Not Found !" description="You may not be enrolled in this lab." backHref="/student/lab" />
  }

  if (sessionData.lab.labType !== 'code-mcq') {
    return <LabMcqState title="MCQ Disabled" description="This lab is Code-only — MCQ questions are disabled." backHref={`/student/lab/${lid}`} />
  }

  if (sessionData.submitted) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-5">
        <div className="shadow-lg rounded-md overflow-hidden w-[20rem] border">
          <div className="py-6 px-6 sm:px-8 flex flex-col justify-center items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
              <Puzzle className="h-6 w-6 text-green-600" />
            </span>
            <p className="font-bold text-xl">MCQ Submitted !</p>
            <p className="text-sm text-muted-foreground">
              Your score: <span className="font-bold text-foreground">{sessionData.score}/{sessionData.mcqs.length}</span>
            </p>
          </div>
        </div>
        <Link href={`/student/lab/${lid}`} className="w-[20rem] bg-primary hover:bg-primary/80 h-9 rounded-md text-white font-semibold flex justify-center items-center">
          Back to Lab
        </Link>
      </div>
    )
  }

  if (sessionData.mcqs.length === 0) {
    return <LabMcqState title="No MCQ Questions" description="This lab has no MCQ questions yet." backHref={`/student/lab/${lid}`} />
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger>
        <LabMcqView mcqs={sessionData.mcqs} lid={lid} />
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Help?</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
};

export default LabMcqSession
