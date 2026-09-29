import { useId } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldX } from 'lucide-react'
import { Button, EmptyState } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { usePage } from '@/shared/hooks/usePage'

export function SettingsAccessDenied() {
  const titleId = useId()
  const navigate = useNavigate()
  usePage('Acceso denegado')

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <h1 id={titleId} className="text-2xl font-semibold text-neutral-900">
        Acceso denegado
      </h1>
      <EmptyState
        icon={<ShieldX className="h-6 w-6" />}
        title="No tienes permisos para acceder a Configuración"
        description="Esta sección está disponible únicamente para usuarios con rol de administrador. Si crees que se trata de un error, comunícate con el administrador del sistema."
        action={
          <Button
            onClick={() => navigate(ROUTES.protected.management.dashboard)}
          >
            Volver al panel
          </Button>
        }
      />
    </section>
  )
}
