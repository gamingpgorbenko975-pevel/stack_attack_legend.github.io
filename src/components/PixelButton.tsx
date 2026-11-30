import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../utils/cn';

export interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  selected?: boolean;
  small?: boolean;
  children?: ReactNode;
}

export function PixelButton({ variant = 'primary', selected, small, className, children, ...rest }: PixelButtonProps) {
  return (
    <button
      type="button"
      className={cn('pbtn', variant, selected && 'selected', small && 'small', className)}
      {...rest}
    >
      {children}
    </button>
  );
}
