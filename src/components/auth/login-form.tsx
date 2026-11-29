"use client"
import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/ui/password-input"
import { LoaderIcon, ArrowLeft, KeyRound, ShieldCheck } from "lucide-react"
import * as z from "zod"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage
} from "@/components/ui/form"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { LoginSchema } from "@/schemas/auth-schema"
import { FormError } from "./form-error"
import { FormSuccess } from "./form-success"
import { login } from "@/actions/login"
import { submitPasswordResetRequest } from "@/actions/reset-requests"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useLookups } from "@/hooks/use-lookups"
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from "@/components/ui/input-otp"

export function LoginForm() {
    const form = useForm<z.infer<typeof LoginSchema>>({
        resolver: zodResolver(LoginSchema),
        defaultValues: {
            email: '',
            password: ''
        }
    })

    const [isLoading, startTransition] = useTransition()
    const [error, setError] = useState<string | undefined>("")
    const [success, setSuccess] = useState<string | undefined>("")

    // Next 16: a Server Action that ends in redirect() REJECTS its client
    // promise with a NEXT_REDIRECT error (handled by the router — navigation
    // proceeds). That rejection is success for us: the session was issued.
    // Treating it as an error painted a wrong "Something went wrong" flash
    // right before every successful redirect — gate on the digest instead.
    const isRedirectError = (e: unknown) =>
        typeof e === "object" && e !== null &&
        "digest" in e && typeof (e as { digest: unknown }).digest === "string" &&
        (e as { digest: string }).digest.startsWith("NEXT_REDIRECT")

    // Super admin second step — after valid credentials the action returns
    // { twoFactor: true } and we show the 4-digit auth code panel instead
    // of the email/password fields.
    const [twoFactor, setTwoFactor] = useState(false)
    const [authCode, setAuthCode] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")

    // "Forgot password" flow — offered after a failed sign-in with wrong
    // credentials; opens the reset-request card (email + rollnumber + batch
    // + department must all match before a request reaches the admins).
    const [showResetOption, setShowResetOption] = useState(false)
    const [showResetCard, setShowResetCard] = useState(false)

    const handleSubmit = (values: z.infer<typeof LoginSchema>) => {
        setError("");
        setSuccess("");

        startTransition(() => {
            login(values)
                .then((data) => {
                    if (data?.error) {
                        setError(data.error);
                        // Wrong credentials → surface the self-service reset
                        // option below the form. Other failures (lockout,
                        // disabled account) never offer it.
                        setShowResetOption(data.error === "Invalid Credentials");
                        return;
                    }
                    setShowResetOption(false);
                    if (data?.twoFactor) {
                        // Keep the credentials client-side only for the
                        // immediately-following verify call; never stored.
                        setEmail(values.email);
                        setPassword(values.password);
                        setAuthCode("");
                        setTwoFactor(true);
                        setSuccess("Credentials verified. Enter the 4-digit auth code.");
                    }
                })
                .catch((e) => {
                    if (isRedirectError(e)) {
                        // Session issued — the router is already navigating.
                        setSuccess("Login successful! Redirecting...");
                        return;
                    }
                    setShowResetOption(false);
                    // Friendly warning only — raw/internal errors are never
                    // surfaced on the login page (network hiccups, transient
                    // server faults, etc. all land on the same copy).
                    setError("Unable to sign in right now. Please check your internet connection and try again.");
                });
        });
    }

    const handleVerify = () => {
        setError("");
        setSuccess("");
        if (!/^\d{4}$/.test(authCode)) {
            setError("Enter the 4-digit auth code");
            return;
        }
        startTransition(() => {
            login({ email, password, code: authCode })
                .then((data) => {
                    if (data?.error) {
                        setError(data.error);
                        return;
                    }
                })
                .catch((e) => {
                    if (isRedirectError(e)) {
                        setSuccess("Login successful! Redirecting...");
                        return;
                    }
                    // Same friendly warning — no raw/internal error text.
                    setError("Unable to sign in right now. Please check your internet connection and try again.");
                });
        });
    }

    if (twoFactor) {
        return (
            <div className="grid gap-6">
                <div className="flex flex-col items-center gap-2 text-center">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-purple-100 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400">
                        <ShieldCheck className="h-5 w-5" aria-hidden />
                    </span>
                    <p className="text-sm font-medium">Super Admin verification</p>
                    <p className="text-xs text-muted-foreground">
                        Enter the static 4-digit auth code to continue
                    </p>
                </div>
                <div className="flex flex-col items-center gap-3">
                    <InputOTP
                        maxLength={4}
                        value={authCode}
                        onChange={(v) => {
                            setAuthCode(v);
                            setError("");
                        }}
                        disabled={isLoading}
                        aria-label="4-digit auth code"
                    >
                        <InputOTPGroup>
                            <InputOTPSlot index={0} />
                            <InputOTPSlot index={1} />
                            <InputOTPSlot index={2} />
                            <InputOTPSlot index={3} />
                        </InputOTPGroup>
                    </InputOTP>
                    <FormError message={error} />
                    <FormSuccess message={success} />
                    <Button
                        className="w-full"
                        onClick={handleVerify}
                        disabled={isLoading || authCode.length !== 4}
                    >
                        {isLoading && (
                            <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Verify &amp; Sign In
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground"
                        disabled={isLoading}
                        onClick={() => {
                            setTwoFactor(false);
                            setAuthCode("");
                            setError("");
                            setSuccess("");
                        }}
                    >
                        <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                        Back to login
                    </Button>
                </div>
            </div>
        )
    }

    if (showResetCard) {
        return (
            <ResetRequestCard
                onBack={() => {
                    setShowResetCard(false);
                    setError("");
                    setSuccess("");
                }}
            />
        )
    }

    return (
        <div className="grid gap-6">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)}>
                    <div className="grid gap-2">
                        <div className="grid gap-1">
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email</FormLabel>
                                        <FormControl>
                                            <Input
                                                {...field}
                                                disabled={isLoading}
                                                placeholder="user@atom.com"
                                                type="email"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid gap-1">
                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Password</FormLabel>
                                        <FormControl>
                                            <PasswordInput
                                                {...field}
                                                disabled={isLoading}
                                                placeholder="******"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormError message={error} />
                        <FormSuccess message={success} />
                        <Button disabled={isLoading}>
                            {isLoading && (
                                <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Sign In
                        </Button>
                        {showResetOption && (
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-1 border-amber-500/50 text-amber-600 hover:bg-amber-500/10 hover:text-amber-600 dark:text-amber-400"
                                onClick={() => {
                                    setError("");
                                    setSuccess("");
                                    setShowResetCard(true);
                                }}
                            >
                                <KeyRound className="mr-2 h-4 w-4" aria-hidden />
                                Reset your password
                            </Button>
                        )}
                    </div>
                </form>
            </Form>
        </div>
    )
}

/**
 * "Forgot password" card shown after "Reset your password" is clicked
 * following a failed sign-in. The student proves identity with email +
 * rollnumber + batch + department — ALL must match their stored profile
 * before a reset request is sent to the admin & super admin; anything else
 * answers the same generic "incorrect details" error (no account probing).
 */
function ResetRequestCard({ onBack }: { onBack: () => void }) {
    const { batches, departments } = useLookups()

    const [resetEmail, setResetEmail] = useState("")
    const [rollnumber, setRollnumber] = useState("")
    const [batch, setBatch] = useState("")
    const [department, setDepartment] = useState("")
    const [resetError, setResetError] = useState<string | undefined>("")
    const [resetSuccess, setResetSuccess] = useState<string | undefined>("")
    const [isSubmitting, startSubmit] = useTransition()

    const handleSubmit = () => {
        setResetError("");
        setResetSuccess("");

        if (!resetEmail.trim() || !rollnumber.trim() || !batch || !department) {
            setResetError("Please fill in all the fields.");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) {
            setResetError("Please enter a valid email address.");
            return;
        }

        startSubmit(() => {
            submitPasswordResetRequest({
                email: resetEmail.trim(),
                rollnumber: rollnumber.trim(),
                batch,
                department,
            })
                .then((data) => {
                    if (data?.success) {
                        setResetSuccess(data.success);
                    } else if (data?.error) {
                        setResetError(data.error);
                    }
                })
                .catch(() => {
                    setResetError("Unable to submit the request right now. Please try again.");
                });
        });
    }

    return (
        <div className="grid gap-6">
            <div className="flex flex-col items-center gap-2 text-center">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
                    <KeyRound className="h-5 w-5" aria-hidden />
                </span>
                <p className="text-sm font-medium">Request a password reset</p>
                <p className="text-xs text-muted-foreground">
                    Confirm your account details — if everything matches, a
                    reset request is sent to your admin &amp; super admin.
                </p>
            </div>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmit();
                }}
                className="grid gap-3"
            >
                <div className="grid gap-1.5">
                    <label htmlFor="reset-email" className="text-sm font-medium">
                        Email
                    </label>
                    <Input
                        id="reset-email"
                        type="email"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="you@college.edu"
                        autoComplete="email"
                        disabled={isSubmitting}
                    />
                </div>
                <div className="grid gap-1.5">
                    <label htmlFor="reset-rollnumber" className="text-sm font-medium">
                        Rollnumber
                    </label>
                    <Input
                        id="reset-rollnumber"
                        type="text"
                        value={rollnumber}
                        onChange={(e) => setRollnumber(e.target.value)}
                        placeholder="Your rollnumber"
                        autoComplete="off"
                        disabled={isSubmitting}
                    />
                </div>
                <div className="grid gap-1.5">
                    <label className="text-sm font-medium">Batch</label>
                    <Select
                        value={batch}
                        onValueChange={setBatch}
                        disabled={isSubmitting}
                    >
                        <SelectTrigger className="w-full" aria-label="Batch">
                            <SelectValue placeholder="Select your batch" />
                        </SelectTrigger>
                        <SelectContent>
                            {batches.map((b) => (
                                <SelectItem key={b.value} value={b.value}>
                                    {b.label ?? b.value}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid gap-1.5">
                    <label className="text-sm font-medium">Department</label>
                    <Select
                        value={department}
                        onValueChange={setDepartment}
                        disabled={isSubmitting}
                    >
                        <SelectTrigger className="w-full" aria-label="Department">
                            <SelectValue placeholder="Select your department" />
                        </SelectTrigger>
                        <SelectContent>
                            {departments.map((d) => (
                                <SelectItem key={d.value} value={d.value}>
                                    {d.label ?? d.value}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <FormError message={resetError} />
                <FormSuccess message={resetSuccess} />
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && (
                        <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Send request
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    disabled={isSubmitting}
                    onClick={onBack}
                >
                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    Back to login
                </Button>
            </form>
        </div>
    )
}
