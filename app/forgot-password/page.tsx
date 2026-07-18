import { AuthLogo } from "@/components/auth-logo"
import { AuthLegalFooter } from "@/components/auth-legal-footer"
import { ForgotPasswordForm } from "@/components/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-6 p-6 pb-16 md:p-10">
      <div className="flex w-full max-w-xs flex-col gap-6">
        <AuthLogo />
        <ForgotPasswordForm />
      </div>
      <AuthLegalFooter />
    </div>
  )
}
