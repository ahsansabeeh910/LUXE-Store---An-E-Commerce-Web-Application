import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium tracking-[0.12em] uppercase transition-colors disabled:opacity-45 disabled:pointer-events-none',
        variant === 'primary' &&
          'bg-[var(--accent)] text-[#0a0a08] hover:bg-[var(--accent-hover)] border border-[var(--accent)]',
        variant === 'outline' &&
          'bg-transparent text-[var(--accent)] border border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#0a0a08]',
        variant === 'ghost' &&
          'bg-transparent text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)]',
        variant === 'danger' &&
          'bg-[var(--danger)] text-white border border-[var(--danger)] hover:opacity-90',
        size === 'sm' && 'px-3.5 py-2 text-[11px]',
        size === 'md' && 'px-5 py-2.5 text-xs',
        size === 'lg' && 'px-7 py-3.5 text-xs',
        className
      )}
      {...props}
    />
  );
}
