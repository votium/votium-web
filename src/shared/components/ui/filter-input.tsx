import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { Input } from './input'

export interface FilterInputProps extends Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'size'
> {
  label: ReactNode
  placeholder?: string
  containerClassName?: string
}

export function FilterInput({
  id,
  label,
  placeholder,
  containerClassName,
  ...rest
}: FilterInputProps) {
  return (
    <Input
      id={id}
      label={label}
      hideLabel
      type="search"
      leadingIcon={<Search aria-hidden="true" className="h-4 w-4" />}
      placeholder={
        placeholder ?? (typeof label === 'string' ? label : undefined)
      }
      containerClassName={containerClassName}
      {...rest}
    />
  )
}
