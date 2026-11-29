"use client"

import { Building2 } from "lucide-react"

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

export interface CompanyOption {
    id: string
    name: string
}

interface CompanySelectProps {
    /** Registry options for the owning (lab) question group. */
    companies: { id: string; name: string }[]
    /** Selected company name (stored by name on the question rows). */
    value: string
    onChange: (name: string) => void
    disabled?: boolean
    /** Show a spinner hint while the registry loads. */
    loading?: boolean
    placeholder?: string
}

/**
 * Company picker used on lab-question forms. Options come from the owning
 * question group's company registry (managed on the group's topics page).
 */
export function CompanySelect({
    companies,
    value,
    onChange,
    disabled,
    loading,
    placeholder = "Select company",
}: CompanySelectProps) {
    const hasValue = companies.some((c) => c.name === value)

    return (
        <Select
            onValueChange={onChange}
            value={hasValue ? value : undefined}
            disabled={disabled || loading}
        >
            <SelectTrigger className="w-full">
                <span className="flex min-w-0 items-center gap-2">
                    <Building2 className="size-4 shrink-0 text-muted-foreground" />
                    <SelectValue placeholder={loading ? "Loading companies…" : placeholder} />
                </span>
            </SelectTrigger>
            <SelectContent>
                {companies.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                        No companies yet — add them on the group&apos;s Topics page.
                    </div>
                ) : (
                    companies.map((c) => (
                        <SelectItem key={c.id} value={c.name}>
                            {c.name}
                        </SelectItem>
                    ))
                )}
            </SelectContent>
        </Select>
    )
}

export default CompanySelect
