"use client"

import React from 'react'
import { useParams } from 'next/navigation'
import UnassignLabUser from '@/components/lab-users/lab-user-table/lu-unassign';

interface Params {
    [key: string]: string;
    lid: string;
}

const LabUserUnassignHelper = ({ uid }: { uid: string }) => {
    const { lid } = useParams() as { lid: string };
    return (
        <>
            <UnassignLabUser labId={lid} uid={uid} />
        </>
    )
}

export default LabUserUnassignHelper
