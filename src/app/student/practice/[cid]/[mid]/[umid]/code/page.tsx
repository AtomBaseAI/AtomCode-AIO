import { getCourseModuleByModuleID, getModuleQuestionsByModuleId } from '@/data/student/modules';
import { getAiSettings } from '@/lib/ai-settings';

import CodeView from '@/components/student-role/practice/code/code-view';
import ModuleLockedScreen from '@/components/student-role/module-locked';
import { getStudentModuleLock } from '@/lib/module-access';
import { CircleSlash } from 'lucide-react';
import Link from 'next/link';
import { auth } from '@/auth';
import { TopbarBreadcrumb } from '@/components/topbar-title';
const getSessionUserID = async () => {
    const session = await auth();
    return session?.user?.id
}

const CodeMain = async ({ params }: { params: Promise<{ mid: string, cid: string, umid: string }> }) => {
    const { mid, cid, umid } = await params;
    const uid = await getSessionUserID()
    if (uid === null || uid === undefined) {
        return (
            <>
                <div className="w-full h-screen flex flex-col gap-2 justify-center items-center">
                    <div className=" shadow-lg rounded-md overflow-hidden w-[20rem] order-first lg:order-none border hover:border-red-500" >
                        <div className="py-5 px-6 sm:px-8 flex flex-col justify-center items-center gap-4">
                            <CircleSlash className="h-10 w-10 text-red-400" />
                            Session Expired !
                        </div>
                    </div>
                    <Link href='/student/dashboard' className=" w-[20rem] bg-primary hover:bg-primary/80 h-9 rounded-md text-white font-semibold flex justify-center items-center"> Home </Link>
                </div>
            </>
        )
    }
    // Completion-order gate — deep links cannot bypass the module lock.
    const lock = await getStudentModuleLock(uid, mid)
    if (lock.found && lock.locked) {
        return <ModuleLockedScreen lock={lock} backHref={`/student/courses/${cid}/module`} />
    }
    // Lean client payload — hidden test inputs, expected outputs and the
    // reference solution never enter the RSC payload. Judging happens on
    // the server (POST /api/execute/testcases) which fetches these fields
    // itself by questionId.
    const ModuleQuestions = ((await getModuleQuestionsByModuleId(mid, uid)) || []).map((question) => ({
        ...question,
        input1: "",
        input2: "",
        input3: "",
        output1: "",
        output2: "",
        output3: "",
        sourcecode: null,
    }));
    const courseModule = await getCourseModuleByModuleID(mid)
    // The super admin can turn the ATOM AI tutor off platform-wide — when
    // disabled the tutor UI is not rendered at all (server actions refuse
    // too, so deep-calling it is pointless).
    const aiEnabled = (await getAiSettings()).enabled;
    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Courses", href: "/student/courses" },
                    { label: courseModule?.courseName ?? "Course", href: `/student/courses/${cid}/module` },
                    { label: "Practice", href: `/student/practice/${cid}/${mid}` },
                    { label: "Code" },
                ]}
            />
            <CodeView
                questions={ModuleQuestions}
                mid={mid}
                uid={uid}
                cid={cid}
                umid={umid}
                anyLanguage={courseModule?.anyLanguage ?? false}
                defaultLanguage={courseModule?.courseLanguage}
                aiEnabled={aiEnabled}
            />
        </>
    )
}

export default CodeMain