import * as z from "zod"

export const AddStudentSchema = z.object({
    name: z.string().min(1, {
        message: "Name is required"
    }),
    email: z.string().email({
        message: "Email is required"
    }),
    password: z.string().min(6, {
        message: "Minimum 6 characters required"
    }),
    rollnumber: z.string().min(1, {
        message: "Rollnumber is required"
    }),
    department: z.string().min(1, {
        message: "Departmnet is required"
    }),
    section: z.string().min(1, {
        message: "Section is required",
    }),
    batch: z.string().min(1, {
        message: "Batch is required"
    })
});

export const DeleteStudentSchema = z.object({
    id: z.string()
})
export const DeleteCourseStudentSchema = z.object({
    uid: z.string(),
    cid: z.string()
})

export const StudentTableSchema = z.object({
    id: z.string(),
    rollnumber: z.string().nullable(),
    name: z.string(),
    email: z.string(),
    department: z.string().nullable(),
    section: z.string().nullable(),
    batch: z.string().nullable(),
    github: z.string().nullable(),
    phone: z.string().nullable().optional(),
    linkedin: z.string().nullable().optional(),
    isActive: z.boolean(),
})


export const StudentUpdateSchema = z.object({
    id: z.string(),
    rollnumber: z.string(),
    name: z.string(),
    email: z.string(),
    phone: z.string().optional(),
    department: z.string(),
    section: z.string(),
    batch: z.string(),
    github: z.string().optional(),
    linkedin: z.string().optional(),
    isActive: z.boolean(),

})

export const StudentPasswordResetSchema = z.object({
    id: z.string(),
    password: z.string().optional()
})

/**
 * Public "forgot password" request submitted from the login screen after a
 * failed sign-in. Every field must match the student's stored profile for
 * the request to be accepted (validated server-side).
 */
export const PasswordResetRequestSchema = z.object({
    email: z.string().email({
        message: "Email is required",
    }),
    rollnumber: z.string().min(1, {
        message: "Rollnumber is required",
    }),
    batch: z.string().min(1, {
        message: "Batch is required",
    }),
    department: z.string().min(1, {
        message: "Department is required",
    }),
})

/**
 * Admin-side resolution of a reset request: same contract as the table's
 * reset modal — no password → default (the student's rollnumber).
 */
export const ResolveResetRequestSchema = z.object({
    id: z.string(),
    password: z.string().optional(),
})

/** One row of the /students/resetpasswords table (admin/superadmin). */
export const PasswordResetRequestTableSchema = z.object({
    id: z.string(),
    email: z.string(),
    rollnumber: z.string().nullable(),
    batch: z.string().nullable(),
    department: z.string().nullable(),
    section: z.string().nullable(),
    name: z.string().nullable(),
    status: z.string(),
    createdAt: z.date(),
    isActive: z.boolean(),
})

export type PasswordResetRequestTableType = z.infer<
    typeof PasswordResetRequestTableSchema
>

/**
 * One student record inside a JSON import file (admin/students import).
 * Core identity fields are required; contact/social fields are optional.
 * Password is never part of the file — imported students get the default.
 */
export const ImportStudentSchema = z.object({
    name: z.string().min(1, {
        message: "Name is required",
    }),
    email: z.string().email({
        message: "Email is required",
    }),
    rollnumber: z.string().min(1, {
        message: "Rollnumber is required",
    }),
    department: z.string().min(1, {
        message: "Department is required",
    }),
    section: z.string().min(1, {
        message: "Section is required",
    }),
    batch: z.string().min(1, {
        message: "Batch is required",
    }),
    phone: z.string().optional(),
    github: z.string().optional(),
    linkedin: z.string().optional(),
});

export const BulkImportStudentsSchema = z.array(ImportStudentSchema);

export type BulkImportStudentsType = z.infer<typeof BulkImportStudentsSchema>;

export type StudentTableType = z.infer<typeof StudentTableSchema>

