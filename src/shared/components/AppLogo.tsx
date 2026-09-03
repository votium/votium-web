interface AppLogoProps {
  className?: string
}

export function AppLogo({ className }: AppLogoProps) {
  return (
    <img
      src="/logo-header.webp"
      alt="Votium"
      className={className ?? 'h-8 w-auto'}
    />
  )
}
