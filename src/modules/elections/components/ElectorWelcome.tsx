interface ElectorWelcomeProps {
  displayName: string
}

export function ElectorWelcome({ displayName }: ElectorWelcomeProps) {
  return (
    <header className="space-y-1">
      <h1 className="text-2xl font-semibold break-words text-neutral-900">
        ¡Hola, {displayName}!
      </h1>
      <p className="text-sm text-neutral-600">
        Bienvenido a tu espacio de votación universitaria.
      </p>
    </header>
  )
}

export type { ElectorWelcomeProps }
