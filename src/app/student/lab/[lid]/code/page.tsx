import { CircleSlash } from 'lucide-react'
import Link from 'next/link'
import { auth } from '@/auth'
import { getStudentLabCodeQuestions } from '@/data/student/labs'
import { getAiSettings } from '@/lib/ai-settings'
import CodeView from '@/components/student-role/practice/code/code-view'

const getSessionUserID = async () => {
  const session = await auth();
  return session?.user?.id
}

/**
 * Lab code practice session — the same immersive CodeView used by course
 * practice, running in lab mode: submissions upsert the lab's own attempt
 * rows and every question stays revisitable (latest submission wins).
 * `?qid=` deep-links straight into a specific question from the overview.
 */
const LabCodeSession = async ({
  params,
  searchParams,
}: {
  params: Promise<{ lid: string }>
  searchParams: Promise<{ qid?: string }>
}) => {
  const { lid } = await params
  const { qid } = await searchParams
  const uid = await getSessionUserID()

  if (uid === null || uid === undefined) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4">
        <div className="shadow-lg rounded-md overflow-hidden w-[20rem] border hover:border-red-500">
          <div className="py-5 px-6 sm:px-8 flex flex-col justify-center items-center gap-4">
            <CircleSlash className="h-10 w-10 text-red-400" />
            Session Expired !
          </div>
        </div>
        <Link href="/student/dashboard" className="w-[20rem] bg-primary hover:bg-primary/80 h-9 rounded-md text-white font-semibold flex justify-center items-center">
          Home
        </Link>
      </div>
    )
  }

  const sessionData = await getStudentLabCodeQuestions(lid, uid)
  if (!sessionData) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4">
        <div className="shadow-lg rounded-md overflow-hidden w-[20rem] border hover:border-red-500">
          <div className="py-5 px-6 sm:px-8 flex flex-col justify-center items-center gap-4">
            <CircleSlash className="h-10 w-10 text-red-400" />
            Lab Not Found !
          </div>
        </div>
        <Link href="/student/lab" className="w-[20rem] bg-primary hover:bg-primary/80 h-9 rounded-md text-white font-semibold flex justify-center items-center">
          Back to Labs
        </Link>
      </div>
    )
  }

  // Lean client payload — hidden test inputs, expected outputs and the
  // reference solution never enter the RSC payload. Judging happens on
  // the server (POST /api/execute/testcases) which fetches these fields
  // itself by questionId.
  const labQuestions = sessionData.questions.map((question) => ({
    ...question,
    input1: "",
    input2: "",
    input3: "",
    output1: "",
    output2: "",
    output3: "",
    sourcecode: null,
  }));

  // The ATOM AI tutor respects the platform-wide switch, same as courses.
  const aiEnabled = (await getAiSettings()).enabled;

  return (
    <CodeView
      questions={labQuestions}
      // Course-context ids are unused in lab mode; the lab id drives
      // submissions, draft storage and navigation.
      mid=""
      cid=""
      umid=""
      uid={uid}
      labId={lid}
      initialQuestionId={qid}
      anyLanguage={false}
      aiEnabled={aiEnabled}
    />
  )
}

export default LabCodeSession
