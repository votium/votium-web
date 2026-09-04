import { AuthGuard } from '@/shared/components/auth'
import { PagePlaceholder } from '@/shared/components/PagePlaceholder'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'

export function SettingsPage() {
  return (
    <AuthGuard
      allowedRoles={[USER_ROLES.ADMINISTRATOR]}
      redirectTo={ROUTES.protected.management.dashboard}
    >
      <PagePlaceholder
        title="Settings"
        description="Administrator-only system settings."
      />
    </AuthGuard>
  )
}
