import { cn } from '../../lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse bg-[var(--card-elevated)]', className)} aria-hidden="true" />;
}

export function ProductCardSkeleton() {
  return (
    <div className="border border-[var(--border)] bg-[var(--card)]">
      <Skeleton className="aspect-square w-full" />
      <div className="p-5 space-y-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-9 w-full mt-2" />
      </div>
    </div>
  );
}
