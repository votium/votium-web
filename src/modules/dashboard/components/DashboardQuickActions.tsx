import { Link } from 'react-router-dom'
import { Upload, UserCheck, UserPlus, Users, Vote, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Card } from '@/shared/components/ui'
import { ROUTES, USER_ROLES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import type { UserRole } from '@/shared/types/auth.types'
import { DashboardSection } from './DashboardSection'

interface QuickAction {
  label: string
  description: string
  to: string
  icon: LucideIcon
}

const QUICK_ACTIONS: { roles: UserRole[]; action: QuickAction }[] = [
  {
    roles: [USER_ROLES.ADMINISTRATOR],
    action: {
      label: 'Crear elección',
      description: 'Inicia el proceso de creación de una nueva elección.',
      to: ROUTES.protected.management.electionCreate,
      icon: Vote,
    },
  },
  {
    roles: [USER_ROLES.ADMINISTRATOR],
    action: {
      label: 'Cargar votantes',
      description: 'Importa votantes de forma masiva desde un archivo CSV.',
      to: ROUTES.protected.management.electorsImport,
      icon: Upload,
    },
  },
  {
    roles: [USER_ROLES.ADMINISTRATOR],
    action: {
      label: 'Crear candidato',
      description: 'Registra un nuevo candidato en el sistema.',
      to: `${ROUTES.protected.management.candidates}?create=1`,
      icon: UserPlus,
    },
  },
  {
    roles: [USER_ROLES.AUDITOR],
    action: {
      label: 'Consultar elecciones',
      description: 'Revisa el listado de elecciones registradas.',
      to: ROUTES.protected.management.elections,
      icon: Vote,
    },
  },
  {
    roles: [USER_ROLES.AUDITOR],
    action: {
      label: 'Consultar votantes',
      description: 'Consulta el padrón de votantes registrados.',
      to: ROUTES.protected.management.electors,
      icon: UserCheck,
    },
  },
  {
    roles: [USER_ROLES.AUDITOR],
    action: {
      label: 'Consultar candidatos',
      description: 'Consulta los candidatos registrados.',
      to: ROUTES.protected.management.candidates,
      icon: Users,
    },
  },
]

export function DashboardQuickActions() {
  const { user } = useAuth()
  const role = user?.role
  const actions = role
    ? QUICK_ACTIONS.filter((entry) => entry.roles.includes(role)).map(
        (entry) => entry.action,
      )
    : []

  if (actions.length === 0) {
    return null
  }

  return (
    <DashboardSection
      title="Acciones rápidas"
      description="Atajos a las tareas más frecuentes del portal."
      icon={Zap}
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {actions.map(({ label, description, to, icon: Icon }) => (
          <Card key={to}>
            <Link
              to={to}
              className="focus-visible:ring-primary-500 hover:bg-primary-50/60 flex h-full min-h-11 items-start gap-3 rounded-lg p-4 transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <span
                aria-hidden="true"
                className="bg-primary-50 text-primary-600 mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-neutral-900">
                  {label}
                </span>
                <span className="mt-0.5 block text-sm text-neutral-600">
                  {description}
                </span>
              </span>
            </Link>
          </Card>
        ))}
      </div>
    </DashboardSection>
  )
}
