import { ChangePasswordForm } from "@/components/settings/change-password-form"

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account settings.</p>
      </div>
      <ChangePasswordForm />
    </div>
  )
}
