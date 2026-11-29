"use client"

import React, { useEffect, useState } from 'react'
import { Button } from "@/components/ui/button"
import { LayoutDashboard, Settings, PieChart, Package, Layers, FlaskConical, ShieldCheck, Users, ShipWheel, Minimize, Maximize, Code, Code2, IndianRupee, Trophy } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { ThemeToggle } from "@/components/theme-toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { enterFullscreen, exitFullscreen, fullscreenCheck } from '@/hooks/fullscreen'

const Sidebar = ({ role }: { role?: string }) => {
  const router = useRouter()
  const pathname = usePathname()

  // Super-admin-only surfaces — the role arrives server-side from the
  // layouts, so regular admins never even render these buttons.
  const isSuperAdmin = role === 'superadmin'

  // URL separation: admins browse /admin/*, super admins browse /superadmin/*.
  // The admin-panel pages themselves are shared (rendered via the next.config
  // fallback rewrite), but every nav link points at the caller's own prefix.
  const base = isSuperAdmin ? '/superadmin' : '/admin'

  const [fullscreen, setFullscreen] = useState(fullscreenCheck())

  useEffect(() => {
    const handleFullscreenChange = () => setFullscreen(fullscreenCheck())

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange)
    document.addEventListener('mozfullscreenchange', handleFullscreenChange)
    document.addEventListener('MSFullscreenChange', handleFullscreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange)
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange)
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange)
    }
  }, [])

  const toggleFullscreen = () => {
    if (fullscreen) {
      exitFullscreen()
    } else {
      const element = document.documentElement
      enterFullscreen(element)
    }
  }


  const isActive = (path: string) => pathname.startsWith(path)

  return (
    <aside className="sticky top-0 left-0 z-50 flex h-svh w-14 flex-col border-r border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-lg sm:w-20">
      {/* min-h-0 + flex-1: the nav scrolls internally on very short viewports
          instead of pushing the bottom cluster (settings icon) off-screen */}
      <div className="flex min-h-0 flex-1 flex-col justify-between">
        <nav className="my-4 flex min-h-0 flex-1 flex-col space-y-4 overflow-y-auto">

          <span onClick={() => router.push(`${base}/dashboard`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive(`${base}/dashboard`) ? 'text-primary border-primary' : ''}`}>
            <span className='h-6 w-6'>
              <LayoutDashboard fill='none' />
            </span>
          </span>

          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <span onClick={() => router.push(`${base}/questions-groups`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive(`${base}/questions`) ? 'text-primary border-primary' : ''}`}>
                  <span className='h-6 w-6'>
                    <Package fill='none' />
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Questions</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <span onClick={() => router.push(`${base}/courses`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive(`${base}/courses`) ? 'text-primary border-primary' : ''}`}>
                  <span className='h-6 w-6'>
                    <Layers fill='none' />
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Courses</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <span onClick={() => router.push(`${base}/labs`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive(`${base}/labs`) ? 'text-primary border-primary' : ''}`}>
                  <span className='h-6 w-6'>
                    <FlaskConical fill='none' />
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Labs</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>


          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <span onClick={() => router.push(`${base}/staffs`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive(`${base}/staffs`) ? 'text-primary border-primary' : ''}`}>
                  <span className='h-6 w-6'>
                    <ShipWheel fill='none' />
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Staffs</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <span onClick={() => router.push(`${base}/students`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive(`${base}/students`) ? 'text-primary border-primary' : ''}`}>
                  <span className='h-6 w-6'>
                    <Users fill='none' />
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Students</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <span onClick={() => router.push(`${base}/results`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive(`${base}/results`) ? 'text-primary border-primary' : ''}`}>
                  <span className='h-6 w-6'>
                    <PieChart fill='none' />
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Analysis</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <span onClick={() => router.push(`${base}/leaderboard`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive(`${base}/leaderboard`) ? 'text-primary border-primary' : ''}`}>
                  <span className='h-6 w-6'>
                    <Trophy fill='none' />
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Leaderboard</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <span onClick={() => router.push(`${base}/ide`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive(`${base}/ide`) ? 'text-primary border-primary' : ''}`}>
                  <span className='h-6 w-6'>
                    <Code2 fill='none' />
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Open IDE</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {isSuperAdmin && (
            <>
              <TooltipProvider>
                <Tooltip >
                  <TooltipTrigger asChild>
                    <span onClick={() => router.push("/superadmin/admins")} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive('/superadmin/admins') ? 'text-primary border-primary' : ''}`}>
                      <span className='h-6 w-6'>
                        <ShieldCheck fill='none' />
                      </span>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side='right'>
                    <p className='z-50'>Admins</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <TooltipProvider>
                <Tooltip >
                  <TooltipTrigger asChild>
                    <span onClick={() => router.push("/superadmin/revenue")} className={`inline-flex items-center justify-center border-l-4 border-transparent py-3 transition-colors cursor-pointer ${isActive('/superadmin/revenue') ? 'text-primary border-primary' : ''}`}>
                      <span className='h-6 w-6'>
                        <IndianRupee fill='none' />
                      </span>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side='right'>
                    <p className='z-50'>Revenue</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </>
          )}
        </nav>


        {/* Auto height (was fixed h-30 < content): the fixed 120px box made
            the fullscreen/theme/settings cluster overflow the h-screen aside,
            growing the page (vertical scrollbar) and clipping the gear icon */}
        <div className="flex w-full flex-col items-center pb-3 ">
          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <Button
                  className="hover:text-primary bg-transparent hover:bg-transparent my-1 border-0 shadow-none text-black dark:text-white  cursor-pointer"
                  size="icon"
                  onClick={toggleFullscreen}>
                  {fullscreen ? (
                    <Minimize className='h-6 w-6 text-primary' />
                  ) : (
                    <Maximize className='h-6 w-6' />
                  )}
                  <span className="sr-only">Toggle fullscreen</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Fullscreen</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip >
              {/* TooltipTrigger needs a real DOM child to attach its ref — the
                  AnimatedThemeToggler owns its internal ref, so bridge a span */}
              <TooltipTrigger asChild>
                <span className="my-1 inline-flex cursor-pointer">
                  <ThemeToggle />
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Theme</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip >
              <TooltipTrigger asChild>
                <span onClick={() => router.push(`${base}/settings`)} className={`inline-flex items-center justify-center border-l-4 border-transparent py-2 my-1 w-full transition-colors  cursor-pointer ${isActive(`${base}/settings`) ? 'text-primary border-primary' : ''}`}>
                  <span className='h-6 w-6'>
                    <Settings fill='none' />
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent side='right'>
                <p className='z-50'>Settings</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

        </div>
      </div>
    </aside>

  )
}

export default Sidebar
