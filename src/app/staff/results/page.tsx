import { CourseTableSchema } from "@/schemas/course-schema"
import { DownloadCloud, PieChart, Trophy, ClipboardList } from "lucide-react"
import Link from "next/link"
import React from "react"
import { z } from "zod"

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { getAllStaffCourses } from "@/data/staff/courses"
import { auth } from "@/auth"
import { TopbarTitle } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"

const getSession = async () => {
  const session = await auth();
  return session;
}

async function fetchCourses(staffID: string) {
  const courses = await getAllStaffCourses(staffID)
  return z.array(CourseTableSchema).parse(courses)
}


const Results = async () => {
  const staffsession = await getSession();
  if (staffsession?.user?.id === undefined) {
    return null;
  }
  const staffID = staffsession?.user.id;
  const coursesData = await fetchCourses(staffID)
  if (coursesData.length === 0) {
    return (
      <div className="w-full flex flex-col gap-2 mx-8 px-8">
        <TopbarTitle>Analysis</TopbarTitle>
        <EmptyState
          title="No Courses Enrolled !"
          description="Courses assigned to you will appear here with their leaderboard, analysis and result matrix."
        />
      </div>
    )
  }
  return (
    <div className='w-full flex flex-col gap-2 mx-8 px-8'>
      <TopbarTitle>Analysis</TopbarTitle>
      <div className="h-full w-full mx-auto flex flex-wrap flex-row justify-start gap-x-4 gap-y-4">
        {coursesData.map((course, index) => (
          <React.Fragment key={index}>
            <div className="w-[24%] h-[8rem] shadow-lg rounded-md overflow-hidden order-first lg:order-none border hover:border-primary" >
              <div className="px-6 sm:px-8 h-2/3">
                <div className='flex w-full h-full flex-row items-center justify-center'>
                  <div className='w-full flex items-center justify-start h-14'>
                    <h2 className="text-sm sm:text-2xl font-semibold">{course.title}</h2>
                  </div>
                </div>
              </div>
              <div className='w-full flex flex-row  justify-center h-1/3 border-t-2'>
                <TooltipProvider>
                  <Tooltip >
                    <TooltipTrigger asChild>
                      <Link href={`/staff/results/${course.id}/leaderboard`} className='flex flex-row items-center justify-center w-full h-full border-r-2 dark:bg-yellow-600/10 hover:dark:bg-yellow-600/20 bg-yellow-300/10 hover:bg-yellow-300/20 text-sm font-bold '>
                        <Trophy className="h-5 w-5  text-yellow-500" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side='bottom' className='bg-yellow-500'>
                      <p className='z-50'>Leaderboard</p>
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip >
                    <TooltipTrigger asChild>
                      <Link href={`/staff/results/${course.id}/analysis`} className='flex flex-col items-center justify-center w-full h-full  border-r-2 dark:bg-primary/15 hover:dark:bg-primary/25 bg-primary/10 hover:bg-primary/20 text-sm font-bold'>
                        <PieChart className="h-5 w-5  text-purple-600" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side='bottom' className='bg-purple-500'>
                      <p className='z-50'>Analysis</p>
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip >
                    <TooltipTrigger asChild>
                      <Link href={`/staff/results/${course.id}/completion`} className='flex flex-col items-center justify-center w-full h-full  border-r-2 dark:bg-green-600/10 bg-green-300/10 hover:dark:bg-green-600/20 hover:bg-green-300/20 text-sm font-bold'>
                        <DownloadCloud className="h-5 w-5  text-green-600" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side='bottom' className='bg-green-500'>
                      <p className='z-50'>Result Matrix</p>
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip >
                    <TooltipTrigger asChild>
                      <Link href={`/staff/results/${course.id}/assessments`} className='flex flex-col items-center justify-center w-full h-full dark:bg-cyan-600/10 bg-cyan-300/10 hover:dark:bg-cyan-600/20 hover:bg-cyan-300/20 text-sm font-bold'>
                        <ClipboardList className="h-5 w-5 text-cyan-600" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side='bottom' className='bg-cyan-500'>
                      <p className='z-50'>Assessments</p>
                    </TooltipContent>
                  </Tooltip>

                </TooltipProvider>
              </div>
            </div>
          </React.Fragment>
        ))
        }
      </div>
    </div >
  )
}

export default Results