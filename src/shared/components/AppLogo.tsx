interface AppLogoProps {
  className?: string
  variant?: 'header' | 'login'
}

export function AppLogo({ className, variant = 'header' }: AppLogoProps) {
  return (
    <img
      src={variant === 'login' ? '/logo-login.webp' : '/logo-header.webp'}
      alt="Votium"
      className={className ?? 'h-8 w-auto'}
    />
  )
}
