import type { ReactNode } from 'react';
import { cn } from './cn';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'app-card p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-3',
        className
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-[var(--app-soft)] border border-[var(--app-border)] flex items-center justify-center text-[#5d1d4a] dark:text-[#f06343]">
        {icon}
      </div>
      <h3 className="font-heading font-bold text-base text-[var(--app-heading)]">{title}</h3>
      {description && (
        <p className="text-sm text-[var(--app-muted)] max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
