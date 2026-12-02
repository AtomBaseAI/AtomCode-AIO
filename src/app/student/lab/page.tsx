import { Book, FlaskConical } from 'lucide-react'
import React from 'react'
import { getUserLabsWithProgress } from '@/data/student/labs'
import { TopbarTitle } from '@/components/topbar-title'
import { auth } from '@/auth'
import StudentLabCard from '@/components/student-role/labs/lab-card'

const getSessionUserID = async () => {
  const session = await auth();
  return session?.user?.id
}

/**
 * Student labs — the labs this student is enrolled in (UserLab rows).
 * Mirrors /student/courses: same content-span spacing rule and the same
 * rich card layout, with lab progress instead of course progress.
 */
const Labs = async () => {
  const uid = await getSessionUserID()
  if (uid === null || uid === undefined) {
    return (
      <div className="flex h-full w-full flex-1 flex-col gap-6 p-4 pb-8 md:p-8">
        <TopbarTitle>Labs</TopbarTitle>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-10 text-center">
          <FlaskConical className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground">Not logged in.</p>
        </div>
      </div>
    )
  }
  const labsData = await getUserLabsWithProgress(uid);
  return (
    // Same content-span spacing rule as /student/courses.
    <div className="flex h-full w-full flex-1 flex-col gap-6 p-4 pb-8 md:p-8">
      <TopbarTitle>Labs</TopbarTitle>
      {labsData.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-10 text-center">
          <FlaskConical className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground">No labs enrolled.</p>
          <p className="max-w-md text-sm text-muted-foreground/80">
            Labs are interview-prep practice spaces your administrator enrolls
            you into — they will appear here once assigned.
          </p>
        </div>
      ) : (
        // Full-width responsive card grid — same rhythm as /student/courses.
        <div className="grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {labsData.map((lab) => (
            <StudentLabCard
              key={lab.labId}
              labId={lab.labId}
              title={lab.title}
              logo={lab.logo}
              labType={lab.labType}
              codeQuestionsCount={lab.codeQuestionsCount}
              mcqQuestionsCount={lab.mcqQuestionsCount}
              progress={lab.progress}
              locked={lab.locked}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default Labs
