import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/shared/utils/cn'

type CardProps = ComponentPropsWithoutRef<'div'>

function Card({ className, ...rest }: CardProps) {
  return (
    <div
      className={cn('rounded-lg border border-neutral-200 bg-white', className)}
      {...rest}
    />
  )
}

type CardHeaderProps = ComponentPropsWithoutRef<'div'>

function CardHeader({ className, ...rest }: CardHeaderProps) {
  return <div className={cn('flex flex-col gap-1 p-5', className)} {...rest} />
}

type CardTitleProps = ComponentPropsWithoutRef<'h3'>

function CardTitle({ className, children, ...rest }: CardTitleProps) {
  return (
    <h3
      className={cn('text-base font-semibold text-neutral-900', className)}
      {...rest}
    >
      {children}
    </h3>
  )
}

type CardDescriptionProps = ComponentPropsWithoutRef<'p'>

function CardDescription({
  className,
  children,
  ...rest
}: CardDescriptionProps) {
  return (
    <p
      className={cn('text-sm leading-relaxed text-neutral-600', className)}
      {...rest}
    >
      {children}
    </p>
  )
}

type CardContentProps = ComponentPropsWithoutRef<'div'>

function CardContent({ className, ...rest }: CardContentProps) {
  return <div className={cn('p-5 pt-0', className)} {...rest} />
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent }
export type {
  CardProps,
  CardHeaderProps,
  CardTitleProps,
  CardDescriptionProps,
  CardContentProps,
}
