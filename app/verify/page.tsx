import { AuthLogo } from "@/components/auth-logo"
import { VerifyEmail } from "@/components/verify-email"

export default function VerifyPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-xs flex-col gap-6">
        <AuthLogo />
        <VerifyEmail />
      </div>
    </div>
  )
}
